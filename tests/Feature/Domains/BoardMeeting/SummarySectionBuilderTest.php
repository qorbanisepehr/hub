<?php

use App\Domains\BoardMeeting\Exports\BoardMeetingSheetExport;
use App\Domains\BoardMeeting\Exports\SummarySectionBuilder;
use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\BoardMeeting\Value\MeetingSummary;
use App\Support\Exports\Value\Document\DocumentSection;

/*
 * B12 regression — the sheet's summary section, extracted.
 *
 * The 180-line cluster that chose between two summaries and rendered them
 * used to live inside BoardMeetingSheetExport. It is now
 * SummarySectionBuilder, wired into the sheet with the sheet's own label,
 * field and table helpers — so what these tests pin is the real wiring, not
 * a builder assembled by hand: every section below is built through the
 * sheet's own section map, exactly the path document() takes.
 *
 * The endpoint-level behaviour (headers, file names, formats) is
 * BoardMeetingDetailExportTest's; the vocabulary drift between sections and
 * the profile is BoardMeetingProfileTest's. What is left for here is the
 * seam this patch created.
 */

/**
 * The summary section exactly as the sheet builds it for one meeting.
 */
function bm_built_summary_section(BoardMeeting $meeting): DocumentSection
{
    $sheet = app(BoardMeetingSheetExport::class);

    /** @var array<string, callable(BoardMeeting): DocumentSection> $builders */
    $builders = (new ReflectionMethod(BoardMeetingSheetExport::class, 'sectionBuilders'))
        ->invoke($sheet);

    return $builders['summary']($meeting);
}

/** The built section's field values and table cells, flattened to text. */
function bm_built_summary_text(BoardMeeting $meeting): string
{
    $section = bm_built_summary_section($meeting);

    $text = [];

    foreach ($section->fields as $field) {
        $text[] = $field->value;
    }

    foreach ($section->tables as $table) {
        foreach ($table->rows as $row) {
            $text = [...$text, ...$row];
        }
    }

    return implode(' ', $text);
}

describe('the sheet\'s summary section builder', function () {
    it('is what the sheet wires into its section map', function () {
        // The extraction's shape: the summary entry is the builder's own
        // build method bound to a SummarySectionBuilder, not a method on the
        // sheet. A summary section quietly rebuilt on the sheet would put
        // the 180 lines back where they came from.
        $builders = (new ReflectionMethod(BoardMeetingSheetExport::class, 'sectionBuilders'))
            ->invoke(app(BoardMeetingSheetExport::class));

        expect((new ReflectionFunction($builders['summary']))->getClosureThis())
            ->toBeInstanceOf(SummarySectionBuilder::class);
    });

    it('builds the same section the sheet puts on the page', function () {
        // One source of truth for the wiring: the section reached directly
        // through the map must be the section document() carries, so a
        // template print and a direct build can never disagree.
        $meeting = BoardMeeting::factory()->create([
            'summary' => [
                'status' => MeetingSummary::STATUS_OK,
                'executive_summary' => 'بودجه تصویب شد',
                'key_decisions' => ['افزایش بودجه'],
            ],
        ]);

        $onPage = collect(app(BoardMeetingSheetExport::class)->document($meeting)->sections)
            ->first(fn (DocumentSection $one): bool => $one->heading === __('board_meeting.print.sections.summary'));

        $direct = bm_built_summary_section($meeting);

        expect($direct->heading)->toBe($onPage->heading)
            ->and($direct->fields)->toEqual($onPage->fields)
            ->and($direct->tables)->toEqual($onPage->tables);
    });

    it('prefers the accepted summary over a newer undecided one', function () {
        $meeting = BoardMeeting::factory()->create([
            'summary' => [
                'status' => MeetingSummary::STATUS_OK,
                'executive_summary' => 'خلاصهٔ پذیرفته‌شده',
                'pending' => [
                    'status' => MeetingSummary::STATUS_OK,
                    'executive_summary' => 'پیشنهاد تازه',
                ],
            ],
        ]);

        expect(bm_built_summary_text($meeting))
            ->toContain('خلاصهٔ پذیرفته‌شده')
            ->not->toContain('پیشنهاد تازه')
            ->toContain('پذیرفته شده است');
    });

    it('labels an undecided proposal as a proposal rather than the record', function () {
        $meeting = BoardMeeting::factory()->create([
            'summary' => [
                'status' => MeetingSummary::STATUS_NONE,
                'pending' => [
                    'status' => MeetingSummary::STATUS_OK,
                    'executive_summary' => 'پیشنهاد تازه',
                ],
            ],
        ]);

        expect(bm_built_summary_text($meeting))
            ->toContain('پیشنهاد تازه')
            ->toContain('پیشنهادیِ در انتظارِ تصمیم است و پذیرفته نشده')
            ->not->toContain('این خلاصه پذیرفته شده است');
    });

    it('renders prose fields as fields and list fields as tables', function () {
        $meeting = BoardMeeting::factory()->create([
            'summary' => [
                'status' => MeetingSummary::STATUS_OK,
                'executive_summary' => 'بودجه تصویب شد',
                'key_decisions' => ['مصوبهٔ ۴۱', 'مصوبهٔ ۴۲'],
            ],
        ]);

        $section = bm_built_summary_section($meeting);

        $prose = collect($section->fields)
            ->first(fn ($field): bool => $field->value === 'بودجه تصویب شد');

        expect($prose)->not->toBeNull()
            ->and(count($section->tables))->toBe(1)
            ->and($section->tables[0]->caption)->toBe(__('board_meeting.print.fields.key_decisions'))
            ->and($section->tables[0]->rows)->toBe([['مصوبهٔ ۴۱'], ['مصوبهٔ ۴۲']]);
    });

    it('says so plainly, and names the reason, when there is nothing to print', function () {
        expect(bm_built_summary_text(BoardMeeting::factory()->create()))
            ->toContain('برای این جلسه خلاصه‌ای وجود ندارد');

        $failed = BoardMeeting::factory()->create([
            'summary' => [
                'status' => MeetingSummary::STATUS_FAILED,
                'error' => MeetingSummary::REASON_NOT_CONFIGURED,
            ],
        ]);

        expect(bm_built_summary_text($failed))
            ->toContain('هیچ ارائه‌دهنده‌ای پیکربندی نشده است');
    });
});
