<?php

namespace App\Domains\BoardMeeting\Controllers;

use App\Domains\BoardMeeting\Exports\BoardMeetingProfile;
use App\Domains\BoardMeeting\Exports\BoardMeetingSection;
use App\Domains\BoardMeeting\Exports\BoardMeetingSheetExport;
use App\Domains\BoardMeeting\Exports\BoardMeetingTemplateFields;
use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\Templates\Requests\FileTemplateLibraryRequest;
use App\Support\Exports\StreamedFile;
use App\Support\Exports\Templates\FileTemplateLibrary;
use App\Support\Exports\Templates\FileTemplateService;
use App\Support\Exports\Templates\GeneralValues;
use App\Support\Exports\Templates\RangeMacro;
use App\Support\Exports\Templates\TemplateField;
use App\Support\Exports\Templates\TemplateKind;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * The board-meeting side of template authoring: the cheat sheet and the
 * preview.
 *
 * The template library's own endpoints live in the Templates domain now
 * (review B8) — the library is multi-domain and was only ever a tenant of
 * this one. These two stayed, because they are genuinely OF this domain:
 * the fields a template may contain are the meeting's own names, and the
 * preview fills a template with a real meeting, which only a meeting can
 * supply. They ride the same `templates/` URI prefix and the same
 * FileTemplateLibraryRequest validation as the library's routes, so the
 * address never splits even though the ownership did.
 */
final class BoardMeetingTemplateAuthoringController
{
    public function __construct(
        private readonly FileTemplateLibrary $library,
        private readonly FileTemplateService $files,
    ) {}

    /**
     * The names a template may refer to, grouped so repeating rows are visible.
     *
     * The grouping is the whole point of this endpoint. A flat list of 28 names
     * teaches the wrong thing: it cannot say which of them have to share a table
     * row, and that is the single mistake that makes a list render as one line
     * where the author expected twelve.
     */
    public function fields(): JsonResponse
    {
        $registry = new BoardMeetingTemplateFields;

        return response()->json([
            'message' => __('board_meeting.template.fields'),
            'data' => [
                'domain' => $registry->domain(),
                'syntax' => [
                    'open' => '{{',
                    'close' => '}}',
                    // The one name the server never lists as a field because it
                    // is not a value: it is the document itself. Shipped rather
                    // than left for the client to spell, so the marker a template
                    // is recognised by has one definition.
                    'marker' => TemplateKind::CONTENT,
                ],
                // Listed with the domain's own fields rather than as an afterthought,
                // because a placeholder nobody is shown is a placeholder nobody uses —
                // and these four are the ones a GENERAL template needs in order to
                // work on a domain it was not written for.
                'general' => array_map(
                    fn (string $key): array => ['key' => $key, 'label' => __('board_meeting.template.general.'.$key)],
                    GeneralValues::names(),
                ),
                'inline' => array_values(array_map(
                    fn ($field): array => ['key' => $field->key, 'label' => $field->label],
                    array_filter($registry->fields(), fn ($field): bool => ! $field->isRow()),
                )),
                'rows' => $this->rowGroups($registry),

                // THE BULLET LIST, reported as its own list because it is a
                // shape nothing else in this payload describes: a row repeats a
                // TABLE ROW, and a range repeats a BLOCK of paragraphs, which is
                // the only way to get one item per paragraph outside a table.
                // Without this an author would have to guess the marker, and a
                // marker nobody can guess is not a feature.
                'blocks' => $this->blockRanges($registry),

                // The names that accept a separator of the author's own. Nearly
                // every repeating name is a row and takes its shape from the
                // table; these four are prose that happens to be a list.
                'listable' => $registry->listableKeys(),

                // The names that hold a date, and so also answer to
                // `{{name@jalali}}`. REPORTED rather than generated: the cheat sheet
                // is read before any record exists, so there is no value to inspect
                // and only the domain knows which of its names are dates.
                'dates' => array_values(array_map(
                    static fn (TemplateField $field): string => $field->key,
                    array_filter($registry->fields(), static fn (TemplateField $field): bool => $field->isDate),
                )),

                // Which section each value appears in, which is the question a person
                // laying out a template is actually asking. It had no answer while the
                // sections and the values were two separate lists, and a flat list of
                // twenty-two keys does not say that attendee.role lives under the
                // attendees heading.
                'sections' => array_map(
                    static fn (BoardMeetingSection $section): array => [
                        'key' => $section->key,
                        'label' => $section->label,
                        'fields' => $section->fieldKeys(),
                    ],
                    (new BoardMeetingProfile)->sections(),
                ),
            ],
        ]);
    }

    /**
     * The stored template filled with the newest meeting, as a file to open.
     *
     * THE AUTHORING GUIDE CAN CHECK SYNTAX; ONLY THIS CAN SHOW THE LAYOUT. A typo
     * is caught before upload, but "does the attendee table fit the page" is a
     * question about the produced document, and until now the only way to ask it
     * was to run a real export.
     *
     * IT USES THE NEWEST MEETING because a preview needs some record and a meeting
     * picker is a second feature; the newest is the one an author is most likely
     * to recognise. Nothing is stored, and the bytes are in the template's own
     * format.
     *
     * TEMPLATE MANAGEMENT ALONE IS NOT ENOUGH. The file contains a real meeting,
     * so the route also asks for `board-meeting.export`; the same permission that
     * lets somebody take a copy of a meeting away.
     */
    public function preview(FileTemplateLibraryRequest $request, string $slug): StreamedResponse
    {
        $domain = $request->domain();

        // This endpoint is the board-meeting one; another domain's template
        // cannot be filled with a board meeting, so it is not a template this
        // endpoint can preview. (With one registered domain today the request
        // validation has already narrowed this to it; the guard stays for the
        // day a second domain joins the library.)
        if ($domain !== BoardMeetingSheetExport::TEMPLATE_DOMAIN) {
            abort(404, __('board_meeting.template.unknown_domain', ['domains' => $domain]));
        }

        $template = $this->library->find($request->templateFormat(), $domain, $slug);

        if ($template === null) {
            abort(404, __('board_meeting.template.not_found'));
        }

        $meeting = BoardMeeting::query()
            ->orderByDesc('held_on')
            ->orderByDesc('id')
            ->first();

        if ($meeting === null) {
            abort(422, __('board_meeting.template.preview_no_meeting'));
        }

        $file = $this->files->render(
            app(BoardMeetingSheetExport::class),
            $meeting,
            app(BoardMeetingTemplateFields::class),
            $template,
            null,
            $template->format(),
        );

        $filename = 'preview-'.$template->slug().'.'.pathinfo($file->filename, PATHINFO_EXTENSION);

        return StreamedFile::export($file, $filename)->download();
    }

    /**
     * Row fields as the rows they belong to.
     *
     * @return list<array{group: string, columns: list<array{key: string, label: string}>}>
     */
    private function rowGroups(BoardMeetingTemplateFields $registry): array
    {
        // Which label each field's section calls it, so a GROUP can be shown with the
        // same Persian name the document uses rather than a second translation of it
        // kept here. A group and a section are genuinely the same thing seen from two
        // ends — one is how the values repeat, the other is where they appear on the
        // page — so borrowing the label is not a shortcut, it is the same answer.
        $labels = [];

        foreach ((new BoardMeetingProfile)->sections() as $section) {
            foreach ($section->fieldKeys() as $key) {
                $labels[$key] ??= $section->label;
            }
        }

        $groups = [];

        foreach ($registry->fields() as $field) {
            if (! $field->isRow()) {
                continue;
            }

            $groups[$field->group]['group'] = $field->group;
            $groups[$field->group]['label'] ??= $labels[$field->key] ?? $field->group;
            $groups[$field->group]['columns'][] = [
                'key' => $field->key,
                'label' => $field->label,
            ];
        }

        return array_values($groups);
    }

    /**
     * The groups that may be written as a repeated BLOCK rather than a repeated row.
     *
     * Every row group can, and the markers are PHPWord's own `cloneBlock` shape — an
     * author who has written a Word template has already met `{{name}} … {{/name}}`,
     * so this is a spelling they half know rather than one they must be taught.
     *
     * @return list<array{group: string, open: string, close: string}>
     */
    private function blockRanges(BoardMeetingTemplateFields $registry): array
    {
        return array_map(
            static fn (array $group): array => [
                'group' => $group['group'],
                'open' => RangeMacro::open($group['group']),
                'close' => RangeMacro::close($group['group']),
            ],
            $this->rowGroups($registry),
        );
    }
}
