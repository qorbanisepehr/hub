<?php

namespace App\Domains\Templates\Controllers;

use App\Domains\BoardMeeting\Events\FileTemplateDeleted;
use App\Domains\BoardMeeting\Events\FileTemplateUpdated;
use App\Domains\BoardMeeting\Events\FileTemplateUploaded;
use App\Domains\Templates\Requests\FileTemplateLibraryRequest;
use App\Domains\Templates\Requests\ReplaceFileTemplateRequest;
use App\Domains\Templates\Requests\StoreFileTemplateRequest;
use App\Models\User;
use App\Support\Exports\Exceptions\InvalidFileTemplate;
use App\Support\Exports\StreamedFile;
use App\Support\Exports\Templates\FileTemplate;
use App\Support\Exports\Templates\FileTemplateLibrary;
use App\Support\Exports\Templates\FileTemplateService;
use App\Support\Exports\Templates\FileTemplateStore;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * The library of template files documents are exported with.
 *
 * This is the multi-domain library itself — it used to be a tenant of the
 * board-meeting domain, the one that happened to host its endpoints
 * (review B8), while the rows it serves are addressed by a domain key the
 * caller states and the storage, the inspector and the fillers are all
 * domain-neutral already. The board-meeting-specific endpoints — the
 * fields cheat sheet and the preview that fills a template with a real
 * meeting — stayed with their domain in
 * BoardMeetingTemplateAuthoringController; everything here answers for
 * the library, whichever domain a template belongs to.
 *
 * Two read-only views and four writes. The LIST is for the export picker,
 * and each template is reported with the one fact that decides how it
 * behaves — does it have placeholders — because a caller showing "content"
 * or "style" beside the name is answering a question the picker will
 * otherwise be asked again at export time.
 *
 * Every read address — the domain, the format — arrives validated by
 * {@see FileTemplateLibraryRequest}: an unrecognized value is a 422 the
 * caller can see, not the silent fall to Word an unknown format used to
 * buy.
 */
final class FileTemplateController
{
    public function __construct(
        private readonly FileTemplateLibrary $library,
        private readonly FileTemplateService $files,
        private readonly FileTemplateStore $store,
    ) {}

    /**
     * Every template for a domain, default first.
     */
    public function index(FileTemplateLibraryRequest $request): JsonResponse
    {
        $domain = $request->domain();
        $templates = $this->library->forFormatDomain($request->templateFormat(), $domain, $request->entity());

        $changes = $this->library->lastChanges($templates);
        $actors = $this->actorNames($changes);

        return response()->json([
            'message' => __('board_meeting.template.library'),
            'data' => [
                'domain' => $domain,
                // The format the caller asked about, so a Word picker never
                // offers a Markdown frame it could not export from.
                'format' => $request->templateFormat(),
                'templates' => array_map(
                    fn (FileTemplate $template): array => $this->present(
                        $template,
                        $changes[$template->key()] ?? null,
                        $actors,
                    ),
                    $templates,
                ),
            ],
        ]);
    }

    public function store(StoreFileTemplateRequest $request): JsonResponse
    {
        $file = $request->file('file');
        $format = $request->templateFormat();

        try {
            // Inspected once here because the 201 needs the result, then passed
            // into upload() so it does not re-open the same file.
            $inspection = $this->library->inspect($file, $format);
            $template = $this->library->upload(
                file: $file,
                format: $format,
                domain: $request->domain(),
                name: $request->name(),
                entity: null,
                isDefault: $request->isDefault(),
                uploadedBy: $this->actor($request),
                inspected: $inspection,
            );
        } catch (InvalidFileTemplate $rejected) {
            // 422 rather than 500: the file was refused for something about
            // itself, which is the same class of answer as any other validation
            // failure and is shown to the person who uploaded it.
            return response()->json([
                'message' => $rejected->getMessage(),
                'errors' => ['file' => [$rejected->getMessage()]],
            ], 422);
        }

        event(new FileTemplateUploaded($template));

        return response()->json([
            'message' => __('board_meeting.template.saved'),
            'data' => $this->present($template, ['at' => now(), 'by' => $this->actor($request)]),
            // What the file turned out to be, at the moment the person who
            // uploaded it can still do something about it. Whether the generated
            // meeting is written into a template is read off the file rather than
            // chosen, so the answer arrives as a result instead of an intention —
            // and the first place it would otherwise show up is an export somebody
            // has to open to find out they got the other kind.
            'inspection' => $inspection,
        ], 201);
    }

    public function update(FileTemplateLibraryRequest $request, string $slug): JsonResponse
    {
        $template = $this->library->find($request->templateFormat(), $request->domain(), $slug);

        if ($template === null) {
            abort(404, __('board_meeting.template.not_found'));
        }

        $before = $template;

        if ($request->filled('name')) {
            $template = $this->library->rename($template, (string) $request->input('name'), $this->actor($request));
        }

        if ($request->boolean('is_default')) {
            $template = $this->library->promoteDefault($template, $this->actor($request));
        }

        // One event for the one PATCH, and none for a request that changed
        // nothing: an audit row saying "updated" with no diff is noise that makes
        // the rows which matter harder to find.
        if ($before->name() !== $template->name() || $before->isDefault() !== $template->isDefault()) {
            event(new FileTemplateUpdated($before, $template));
        }

        return response()->json([
            'message' => __('board_meeting.template.saved'),
            'data' => $this->present($template, ['at' => now(), 'by' => $this->actor($request)]),
        ]);
    }

    /**
     * Replace the file behind an existing template.
     *
     * Same slug, same name, same format, same default flag: only the bytes and
     * the size/mime that describe them change. A POST rather than the PUT the
     * review suggested, because PHP does not populate `$_FILES` for a PUT
     * multipart request; this is the operation, not the verb.
     */
    public function replace(ReplaceFileTemplateRequest $request, string $slug): JsonResponse
    {
        $template = $this->library->find($request->templateFormat(), $request->domain(), $slug);

        if ($template === null) {
            abort(404, __('board_meeting.template.not_found'));
        }

        try {
            // Inspected once inside replace() — the row's new size is read off
            // the same single opening the response's inspection is — so the
            // archive is opened once, not twice (review B8: the response used
            // to re-inspect the file replace() had already inspected).
            $replacement = $this->library->replace(
                $template,
                $request->file('file'),
                $this->actor($request),
            );
        } catch (InvalidFileTemplate $rejected) {
            return response()->json([
                'message' => $rejected->getMessage(),
                'errors' => ['file' => [$rejected->getMessage()]],
            ], 422);
        }

        event(new FileTemplateUploaded($replacement['template'], replaced: true));

        return response()->json([
            'message' => __('board_meeting.template.replaced'),
            'data' => $this->present($replacement['template'], ['at' => now(), 'by' => $this->actor($request)]),
            // The same rule the upload response follows: the kind is read off
            // the FILE, and the person who replaced it is the only one who can
            // still act on it — the export is the first place a Frame turned
            // Detail would otherwise show up.
            'inspection' => $replacement['inspected'],
        ]);
    }

    /**
     * The stored template file, raw.
     *
     * The first half of the replace loop: a person downloads the current file,
     * edits it, and posts it back through the replacement endpoint. The bytes
     * are the STORED ones — no record is filled into them — so this asks for
     * template management alone, not the record-export permission the preview
     * needs.
     */
    public function download(FileTemplateLibraryRequest $request, string $slug): StreamedResponse
    {
        $template = $this->library->find($request->templateFormat(), $request->domain(), $slug);

        if ($template === null) {
            abort(404, __('board_meeting.template.not_found'));
        }

        $stream = $this->store->readStream($template);

        if ($stream === null) {
            // The row outlived its file. A named 404 rather than a download of
            // nothing, the same honesty the export path applies.
            abort(404, __('board_meeting.template.file_missing'));
        }

        return StreamedFile::callback(
            static function () use ($stream): void {
                stream_copy_to_stream($stream, fopen('php://output', 'w'));
            },
            $template->slug().'.'.$template->format(),
            $this->rawMime($template->format()),
            afterSend: static fn (): bool => fclose($stream),
        )->download();
    }

    public function destroy(FileTemplateLibraryRequest $request, string $slug): JsonResponse
    {
        $template = $this->library->find($request->templateFormat(), $request->domain(), $slug);

        if ($template === null) {
            abort(404, __('board_meeting.template.not_found'));
        }

        $this->library->delete($template);

        event(new FileTemplateDeleted($template));

        return response()->json([
            'message' => __('board_meeting.template.deleted'),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function present(FileTemplate $template, ?array $change = null, array $actors = []): array
    {
        return [
            'slug' => $template->slug(),
            'name' => $template->name(),
            // The format is part of what the row IS, not metadata about the file:
            // a .md template and a .docx template are different templates that
            // happen to be listed together, and a library that cannot say which is
            // which is a list of names with extensions hidden.
            'format' => $template->format(),
            'size' => $template->size(),
            'is_default' => $template->isDefault(),
            // Who last wrote this row and when — the question a letterhead's
            // list is for. Write responses pass the change that just happened
            // (the actor's own request, so the name resolves on the next list
            // read); the list reads the stamp from the store.
            'updated_at' => ($change['at'] ?? null)?->toISOString(),
            'updated_by' => $change['by'] ?? null,
            'updated_by_name' => isset($change['by']) ? ($actors[$change['by']] ?? null) : null,
        ];
    }

    /**
     * The readable name behind every actor id in the changes, in one query.
     *
     * @param  array<string, array{at: Carbon|null, by: int|null}>  $changes
     * @return array<int, string>
     */
    private function actorNames(array $changes): array
    {
        $ids = array_values(array_filter(array_column($changes, 'by')));

        if ($ids === []) {
            return [];
        }

        return User::query()->whereIn('id', $ids)->pluck('name', 'id')->all();
    }

    /**
     * What the raw download claims to be, by the format it is filed under.
     *
     * The stored mime is what the uploader's browser guessed off the bytes, and
     * for a Word file that guess is usually application/zip — the container, not
     * the document. The format is the key the template lives under, so it
     * decides.
     */
    private function rawMime(string $format): string
    {
        return match ($format) {
            FileTemplate::FORMAT_DOCX => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'md' => 'text/markdown',
            'json' => 'application/json',
            default => 'application/octet-stream',
        };
    }

    private function actor(Request $request): ?int
    {
        $user = $request->user();

        return $user === null ? null : (int) $user->getAuthIdentifier();
    }
}
