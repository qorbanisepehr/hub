<?php

namespace App\Domains\BoardMeeting\Models;

use App\Contracts\Documentable;
use App\Contracts\Taggable;
use App\Domains\BoardMeeting\Casts\AgendaItemListCast;
use App\Domains\BoardMeeting\Casts\AttendeeListCast;
use App\Domains\Tagging\Concerns\TaggableTrait;
use App\Support\DocumentableTrait;
use Database\Factories\BoardMeeting\BoardMeetingFactory;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * A board meeting in the registry (ADR-011).
 *
 * Identity is the registry key — `held_on_jalali` + `sequence` — not the
 * date: a meeting is not a date, and one day can hold an extraordinary
 * session. `held_on` stays the Gregorian canonical date every other hub
 * domain uses; `held_on_jalali` is the key the archive files the meeting
 * under, not a second copy of the same value.
 *
 * Ownership is split by column, and the split is enforced here rather
 * than by convention: {@see HUMAN_COLUMNS} are written by people, and
 * the first such write stamps `source_locked_at` so a later re-import
 * can never revert it. The rest of the registry columns belong to the
 * source and are refreshed by `BoardMeetingRegistry::import()`.
 *
 * One column belongs to neither side, and the registry's input contract
 * simply does not carry it: `summary` is the AI job's. A meeting's
 * registry numbers are not a column here at all — they live in the hub
 * Document system, on each usage's `metadata` (`registry_number`/`title`,
 * ADR-011 decision 9). `summary` is deliberately outside the lock: it
 * must regenerate on a locked row. `minutes` is the projection of
 * `minutes_rich`: the editor writes the tree, the server derives the text
 * (ADR-013), and both are human columns, so a formatting-only edit freezes
 * the row just as a wording change does.
 */
#[UseFactory(BoardMeetingFactory::class)]
final class BoardMeeting extends Model implements Documentable, Taggable
{
    use DocumentableTrait;

    /** @use HasFactory<BoardMeetingFactory> */
    use HasFactory;

    use TaggableTrait;

    /**
     * Retagging is a write on the meeting, so `tag.manage` alone is not enough.
     */
    public function tagUpdatePermission(): string
    {
        return 'board-meeting.update';
    }

    /**
     * Columns a human owns. A dirty write to any of these on an existing
     * row is what freezes the source's view of the meeting.
     *
     * @var list<string>
     */
    public const HUMAN_COLUMNS = ['title', 'minutes', 'minutes_rich', 'attendees'];

    /**
     * The origin the hub itself writes: a meeting a person filed by hand
     * (table 7.2). Every other origin value belongs to whichever source
     * produced the row — `farzin` names itself — so this is the one
     * constant rather than an enum of them.
     */
    public const ORIGIN_MANUAL = 'manual';

    protected $fillable = [
        'held_on',
        'held_on_jalali',
        'sequence',
        'title',
        'minutes',
        'minutes_rich',
        'agenda',
        'attendees',
        'summary',
        'origin',
        'provenance',
        'imported_at',
        'source_locked_at',
    ];

    protected function casts(): array
    {
        return [
            'held_on' => 'date',
            'sequence' => 'integer',
            'minutes_rich' => 'array',
            'agenda' => AgendaItemListCast::class,
            'attendees' => AttendeeListCast::class,
            'provenance' => 'array',
            'summary' => 'array',
            'imported_at' => 'datetime',
            'source_locked_at' => 'datetime',
        ];
    }

    /**
     * Freeze the source's ownership the moment a person edits the row.
     * Creation is exempt: an import seeds `minutes`/`attendees` on the
     * row it creates, and that seed is not a human edit.
     */
    protected static function booted(): void
    {
        self::saving(function (self $meeting): void {
            if ($meeting->exists
                && $meeting->source_locked_at === null
                && $meeting->isDirty(self::HUMAN_COLUMNS)) {
                $meeting->source_locked_at = now();
            }
        });
    }

    /** Whether a human has taken over this row. */
    public function isSourceLocked(): bool
    {
        return $this->source_locked_at !== null;
    }

    /**
     * The registry label, e.g. `1404/06/15 — جلسه 2`; the jalali date is
     * stored in `yyyy-MM-dd` form, so the slashes are presentation.
     */
    public function registryLabel(): string
    {
        $date = str_replace('-', '/', $this->held_on_jalali ?? '');

        return $this->sequence > 1
            ? sprintf('%s — جلسه %d', $date, $this->sequence)
            : $date;
    }

    public function getDocumentConfigKey(): ?string
    {
        return 'board-meeting';
    }

    public function getDocumentOwnerLabel(): ?string
    {
        return $this->held_on?->toDateString();
    }
}
