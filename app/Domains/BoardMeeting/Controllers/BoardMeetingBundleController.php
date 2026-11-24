<?php

namespace App\Domains\BoardMeeting\Controllers;

use App\Contracts\DocumentAuthorization;
use App\Domains\BoardMeeting\Jobs\BuildBoardMeetingBundleJob;
use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\BoardMeeting\Requests\BoardMeetingBundleRequest;
use App\Domains\BoardMeeting\Requests\BoardMeetingListRequest;
use App\Domains\BoardMeeting\Services\BoardMeetingBundle;
use App\Domains\BoardMeeting\Services\BoardMeetingListQuery;
use App\Domains\BoardMeeting\Services\SheetTemplateResolver;
use App\Domains\Document\Auth\DocumentAuthorizationContext;
use App\Domains\Document\Enums\DocumentAction;
use App\Domains\Document\Exceptions\DocumentZipLimitExceeded;
use App\Support\Exports\BundleBuilder;
use App\Support\Exports\BundleFile;
use App\Support\Exports\BundleRequest;
use App\Support\Exports\BundleTooLarge;
use App\Support\Exports\DocumentRendererRegistry;
use App\Support\Exports\Queued\ExportFileStore;
use App\Support\Exports\StreamedFile;
use App\Support\Exports\Templates\FileTemplate;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Everything a meeting is, in one archive — one meeting or many, now or
 * queued, plus the catalog of formats the archive can be asked for.
 *
 * Split from the meeting controller (B2) because an archive is assembled
 * from parts the sheet controllers each own a piece of — sheets, scans,
 * manifests — and the assembly is a concern of its own, not a fourth
 * export action hanging off the curation surface.
 *
 * "All" always means **all the list endpoint can show**, under the same
 * filters and the same route permission — never the whole table
 * regardless of what the user is looking at. The selection is resolved
 * through the shared list query for that reason: an export that showed
 * more than the list would be an export nobody asked for.
 */
class BoardMeetingBundleController
{
    public function __construct(
        private readonly BoardMeetingListQuery $listQuery,
        private readonly SheetTemplateResolver $sheetTemplates,
    ) {}

    /**
     * Everything the meeting is, in one archive: the printable sheet plus the
     * scans filed under it.
     *
     * Two permissions, because the archive holds two kinds of thing. The sheet
     * needs `board-meeting.export` — the route's own gate. Each scan needs the
     * document download permission, which the authorization engine resolves from
     * the usage's owner, so this asks for it per usage rather than assuming one
     * permission covers both. Holding only the export permission gets you the
     * sheet and a 403 on the scans, which is exactly the line the PDF already
     * draws when it lists attachments by name and never their content.
     *
     * Deny-all for the same reason the document bundle is: a bundle that
     * quietly contained a file the user may not download would be a way around
     * the permission rather than a use of it. One denial refuses the request.
     *
     * Flat inside, and deliberately so. The document bundle groups by owner
     * because it can hold many entities; a single meeting has exactly one, so a
     * folder named after the meeting containing everything else would be a level
     * of nesting that teaches a reader nothing.
     */
    public function exportBundle(
        BoardMeeting $meeting,
        Request $request,
        BundleBuilder $bundles,
        DocumentAuthorization $documentAuthorization,
        BoardMeetingBundle $bundle,
    ): StreamedResponse {
        $actor = $request->user();

        if ($actor === null) {
            abort(401);
        }

        $meeting->loadMissing('documentUsages.document.category');

        $usages = $meeting->documentUsages;

        foreach ($usages as $usage) {
            if (! $documentAuthorization->authorize(
                $actor,
                DocumentAction::Download,
                DocumentAuthorizationContext::forUsage($usage),
            )) {
                abort(403, __('messages.permission_denied'));
            }
        }

        $limit = (int) config('documents.zip.max_files');

        if ($usages->count() > $limit) {
            throw DocumentZipLimitExceeded::forLimit($limit);
        }

        // See the docblock: three renderings of the sheet ride along by
        // design, and none of the three is redundant.
        $request_ = BundleRequest::sheetsWithAttachments(
            app(DocumentRendererRegistry::class),
            ['pdf', 'docx', 'md'],
        );

        $entries = $bundle->entries([$meeting], $request_);
        $entries = [...$entries, ...$bundle->manifestEntries(
            $bundle->manifest([$meeting], $entries, true),
        )];

        return $this->streamBundle(
            $bundles->build(
                $entries,
                filename: 'board-meeting-'.$meeting->getKey().'-'.now()->format('Y-m-d').'.zip',
                // Over the document cap by the sheets and the two manifest files
                // that are not documents: the cap counts documents, and none of
                // those is one.
                maxEntries: $limit + 5,
                maxBytes: (int) config('documents.zip.max_bytes'),
            ),
        );
    }

    /**
     * Many meetings as one archive.
     *
     * When the result is too large the cap refuses with a 422 rather than
     * quietly raising a ceiling: "narrow your filter" is a better answer than a
     * bundle that succeeds until the day it does not.
     *
     * Permissions are the two-part rule the single-meeting bundle uses. Sheets
     * are behind `board-meeting.export` (the route); attachments are behind
     * `board-meeting.documents.download` (the request, because only it knows
     * whether they were asked for) and then per usage, deny-all.
     */
    public function exportBundleBulk(
        BoardMeetingBundleRequest $bundleRequest,
        BoardMeetingListRequest $listRequest,
        DocumentRendererRegistry $renderers,
        BundleBuilder $bundles,
        DocumentAuthorization $documentAuthorization,
        BoardMeetingBundle $bundle,
        ExportFileStore $store,
    ): StreamedResponse|JsonResponse {
        // From the form request rather than an injected Request: it is already
        // the current request, and one fewer parameter is one fewer thing that
        // can resolve to nothing at dispatch time.
        $actor = $bundleRequest->user();

        if ($actor === null) {
            abort(401);
        }

        $meetings = $this->resolveBundleSelection($bundleRequest, $listRequest)
            ->load('documentUsages.document.category');

        if ($meetings->isEmpty()) {
            abort(422, __('board_meeting.print.bundle_empty'));
        }

        $wants = $bundleRequest->wantsAttachments();
        $formats = $bundleRequest->bundleFormats();

        if ($wants) {
            foreach ($meetings as $meeting) {
                foreach ($meeting->documentUsages as $usage) {
                    if (! $documentAuthorization->authorize(
                        $actor,
                        DocumentAction::Download,
                        DocumentAuthorizationContext::forUsage($usage),
                    )) {
                        abort(403, __('messages.permission_denied'));
                    }
                }
            }
        }

        // Resolved before the queue branch, because the queued path needs the slug
        // too — it resolves the template when it runs rather than carrying a
        // settings row across a serialization boundary.
        $fileTemplate = $this->sheetTemplates->resolve(
            $bundleRequest->fileTemplateSlug(),
            FileTemplate::FORMAT_DOCX,
        );

        // COUNT THE WORK BEFORE RENDERING ANY OF IT. One sheet per meeting per
        // format, the meeting's own files, and the two manifest pages — all
        // knowable from the selection alone. Deciding after the first hundred
        // PDF renders would mean building most of an archive before discovering
        // it has to be thrown away.
        $planned = $meetings->count() * count($formats)
            + ($wants ? $meetings->sum(fn (BoardMeeting $meeting): int => $meeting->documentUsages->count()) : 0)
            + 2;

        // Over the hard cap, refused here rather than queued: a job that will be
        // refused by the same cap an hour later has spent a worker to learn
        // nothing.
        if ($planned > (int) config('exports.bundle.max_entries')) {
            throw BundleTooLarge::forEntries($planned, (int) config('exports.bundle.max_entries'));
        }

        if ($planned > (int) config('exports.queued.sync_entry_limit')) {
            // The ids are frozen here, at request time, rather than the filters:
            // a filter means something different after a deploy than it did when
            // it was clicked, and a job that re-read it could build a different
            // archive than the one that was asked for.
            $token = $store->issueToken();

            BuildBoardMeetingBundleJob::dispatch(
                $token,
                $meetings->modelKeys(),
                $formats,
                $wants,
                $actor->getAuthIdentifier(),
                // The template's SLUG, not the template: a queued build resolves
                // it when it runs rather than carrying a settings row across a
                // serialization boundary, and a slug that has since been deleted
                // answers itself by not being found.
                $fileTemplate?->slug(),
            );

            return response()->json([
                'message' => __('board_meeting.print.bundle_queued'),
                'data' => [
                    'token' => $token,
                    'meeting_count' => $meetings->count(),
                ],
            ], 202);
        }

        $selection = $wants
            ? BundleRequest::sheetsWithAttachments($renderers, $formats)
            : BundleRequest::sheets($renderers, $formats);

        $built = $bundle->entries($meetings->all(), $selection, $fileTemplate);
        $built = [...$built, ...$bundle->manifestEntries(
            $bundle->manifest($meetings->all(), $built, $wants),
        )];

        return $this->streamBundle($bundles->build(
            $built,
            filename: 'board-meetings-'.now()->format('Y-m-d').'.zip',
            maxEntries: (int) config('exports.bundle.max_entries'),
            maxBytes: (int) config('exports.bundle.max_bytes'),
        ));
    }

    /**
     * A finished queued bundle, by its token.
     *
     * The token is the primary key of the stored file, so this is not a back
     * door around the route that queued it — it is the same gate, reached by
     * a different route, and answered from disk rather than rebuilt.
     */
    public function downloadBundle(string $token, ExportFileStore $store): StreamedResponse
    {
        $stored = $store->find($token);

        if ($stored === null) {
            abort(404, __('board_meeting.print.bundle_gone'));
        }

        return StreamedFile::fromDisk($stored['path'], $stored['filename'], 'application/zip')->download();
    }

    /**
     * Ask a queued bundle to stop.
     *
     * Cooperative, and answered the moment the request lands: the marker is
     * written here and the job reads it at the next meeting boundary. What it
     * cannot promise is that it stops *now* — the same limit the summary runs
     * have, and the same reason: a PHP process mid-render is not interruptible
     * from another request.
     */
    public function cancelBundle(string $token): JsonResponse
    {
        BuildBoardMeetingBundleJob::cancel($token);

        return response()->json([
            'message' => __('board_meeting.print.bundle_stop_requested'),
        ]);
    }

    /**
     * The formats a bundle can be rendered in, with their labels.
     *
     * Read from the renderer registry rather than hardcoded in the dialog,
     * because a hardcoded list fails by omission rather than by error: the
     * dialog would simply not offer a format the server is perfectly happy to
     * produce, and nobody would find out until somebody noticed it missing.
     * Asking the registry is also what keeps this and the "unsupported format"
     * validation from being two separate truths about the same thing.
     */
    public function bundleFormats(DocumentRendererRegistry $renderers): JsonResponse
    {
        return response()->json([
            'data' => array_map(
                static fn (string $format): array => [
                    'key' => $format,
                    // Falls back to the key itself rather than to a blank row:
                    // a renderer added without a label should show as `wibble`
                    // in the dialog, which is visible, rather than as nothing,
                    // which is not.
                    'label' => self::formatLabel($format),
                ],
                $renderers->allFormats(),
            ),
        ]);
    }

    private static function formatLabel(string $format): string
    {
        $key = 'exports.formats.'.$format;
        $label = (string) __($key);

        return $label === $key ? $format : $label;
    }

    /**
     * The meetings a bulk bundle covers: an explicit selection when one was
     * given, otherwise everything the list endpoint would show under the
     * current filters.
     *
     * @return Collection<int, BoardMeeting>
     *
     * @throws ModelNotFoundException when a named meeting does not exist, so a
     *                                stale table cannot silently produce a bundle
     *                                of fewer meetings than the dialog promised
     */
    private function resolveBundleSelection(
        BoardMeetingBundleRequest $bundleRequest,
        BoardMeetingListRequest $listRequest,
    ): Collection {
        $ids = $bundleRequest->selectedIds();

        if ($ids === []) {
            return $this->listQuery->scoped($listRequest)->get();
        }

        $meetings = BoardMeeting::query()
            ->whereIn('id', $ids)
            ->orderBy('id')
            ->get();

        if ($meetings->count() !== count($ids)) {
            throw (new ModelNotFoundException)->setModel(BoardMeeting::class, $ids);
        }

        return $meetings;
    }

    /**
     * Stream a finished archive, removing the temp file either way.
     */
    private function streamBundle(BundleFile $bundle): StreamedResponse
    {
        return StreamedFile::fromDisk(
            $bundle->path,
            $bundle->filename,
            $bundle->mimeType,
            afterSend: static fn () => $bundle->delete(),
        )->download();
    }
}
