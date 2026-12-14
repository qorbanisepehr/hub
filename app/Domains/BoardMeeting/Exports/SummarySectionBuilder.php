<?php

namespace App\Domains\BoardMeeting\Exports;

use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\BoardMeeting\Value\MeetingSummary;
use App\Support\Exports\Value\Document\DocumentField;
use App\Support\Exports\Value\Document\DocumentSection;
use App\Support\Exports\Value\Document\DocumentTable;
use Closure;

/**
 * The sheet's summary section, on its own (review B12 — this used to be a
 * 180-line cluster inside {@see BoardMeetingSheetExport}).
 *
 * The section whose whole job is choosing between two summaries. The accepted
 * content wins whenever it exists, because it is the meeting's record. A
 * candidate is printed when there is no accepted content and is labelled the
 * thing it is, at the top, where a reader meets it before the prose: a sheet
 * whose first word is not "accepted" must not be archivable as if it were.
 * Printing the undecided one as if it were the record would be a lie in the
 * one direction nobody can undo.
 *
 * The section is built with the sheet's own presentation — the label
 * resolver, the field assembler and the table assembler are handed in, so
 * the printed vocabulary stays single-sourced on the sheet rather than
 * growing a second copy here.
 */
final class SummarySectionBuilder
{
    /**
     * The summary's value keys, in the order the reader should meet them, with
     * whether the model returns prose or a list. Read off the enum rather than
     * hardcoded: `MeetingSummaryField` is the contract for what a run may
     * produce, and a new field that reached the row without a line here would
     * print as nothing at all.
     *
     * @var list<array{0: string, 1: bool}>
     */
    private const SUMMARY_FIELDS = [
        ['executive_summary', false],
        ['topics', true],
        ['bullet_points', true],
        ['key_decisions', true],
        ['suggested_tags', true],
    ];

    /**
     * @param  Closure(string, ?string=): string  $label  translates a sheet vocabulary key with the raw key as fallback
     * @param  Closure(list<array{0: string, 1: ?string}>): list<DocumentField>  $fields  assembles labeled fields, skipping empty values
     * @param  Closure(list<string>, list<list<string>>, string=): DocumentTable  $table  assembles a table with translated headers
     */
    public function __construct(
        private readonly Closure $label,
        private readonly Closure $fields,
        private readonly Closure $table,
    ) {}

    public function build(BoardMeeting $meeting): DocumentSection
    {
        $stored = (array) $meeting->summary;
        $candidate = (array) ($stored['pending'] ?? []);

        // "The row is the record" is not the same question as "does it hold any
        // prose": a failed run holds none at all, and its news is exactly that.
        // `none` is the one status meaning "asked, and nothing accepted yet", so
        // it is the one that hands the page to the candidate instead.
        $isRecord = ($stored['status'] ?? null) !== null
            && $stored['status'] !== MeetingSummary::STATUS_NONE;
        $hasCandidate = $this->hasContent($candidate);

        $source = $isRecord ? $stored : ($hasCandidate ? $candidate : []);
        $status = (string) ($source['status'] ?? MeetingSummary::STATUS_NONE);

        $fields = ($this->fields)([
            ['status', ($this->label)('statuses.'.$status, $status)],
        ]);

        // The note is what makes the sheet honest: a reader who only skims
        // still learns whether this was ever a decision or only a proposal.
        $note = match (true) {
            $isRecord && $this->hasContent($stored) => ($this->label)('notes.accepted'),
            ! $isRecord && $hasCandidate => ($this->label)('notes.pending'),
            default => ($this->label)('notes.none'),
        };

        $fields[] = new DocumentField(($this->label)('fields.note'), $note);

        if ($reason = $this->reasonOf($source)) {
            $fields[] = new DocumentField(($this->label)('fields.error'), ($this->label)('reasons.'.$reason, $reason));
        }

        if ($run = $this->runFieldsOf($source)) {
            $fields = [...$fields, ...$run];
        }

        $tables = [];

        foreach (self::SUMMARY_FIELDS as [$key, $isList]) {
            $value = $source[$key] ?? null;

            if ($value === null || $value === '' || $value === []) {
                continue;
            }

            $heading = ($this->label)('fields.'.$key, $key);

            if (! $isList) {
                $fields[] = new DocumentField($heading, (string) $value);

                continue;
            }

            $tables[] = ($this->table)(
                columns: ['value'],
                rows: array_map(
                    fn (mixed $entry): array => [$this->entryText($entry)],
                    array_values((array) $value),
                ),
                caption: $heading,
            );
        }

        return new DocumentSection(
            heading: ($this->label)('sections.summary'),
            fields: $fields,
            tables: $tables,
        );
    }

    /**
     * @param  array<string, string|int|float|bool|null>  $stored
     */
    private function hasContent(array $stored): bool
    {
        if (($stored['status'] ?? null) === null) {
            return false;
        }

        foreach (self::SUMMARY_FIELDS as [$key, $isList]) {
            $value = $stored[$key] ?? null;

            if ($isList ? $value !== null && $value !== [] : is_string($value) && $value !== '') {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  array<string, mixed>  $source
     */
    private function reasonOf(array $source): ?string
    {
        $error = $source['error'] ?? null;

        return is_string($error) && $error !== '' ? $error : null;
    }

    /**
     * Who produced the sheet's summary, for provenance on an archived page.
     *
     * @param  array<string, mixed>  $source
     * @return list<DocumentField>
     */
    private function runFieldsOf(array $source): array
    {
        return ($this->fields)([
            ['provider', $source['provider'] ?? null],
            ['model', $source['model'] ?? null],
        ]);
    }

    /**
     * A summary list entry as one line: tags arrive as `{name, slug}` objects
     * and everything else as strings, and a slug is not something a reader of
     * a printed sheet needs.
     */
    private function entryText(mixed $entry): string
    {
        if (is_array($entry)) {
            return (string) ($entry['name'] ?? '');
        }

        return (string) $entry;
    }
}
