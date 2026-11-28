<?php

namespace App\Domains\BoardMeeting\Events;

use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Support\Audit\BaseAuditEvent;

/**
 * A person created a meeting by hand (table 7.2) — the one way a row
 * enters the registry without a source behind it.
 *
 * For every synced row the registry's aggregate `boardmeeting.synced`
 * event is the birth record; a manual row has no sync, so without this
 * event its origin story — who filed it, under which key — would exist
 * nowhere in the audit trail at all. The `new` side of the diff is the
 * whole born-human payload plus the registry key, because that key is the
 * part of the row a person chose rather than received.
 *
 * The row is locked against the source from its first save, so this is
 * also the audit trace of that lock's other entry point, beside
 * {@see BoardMeetingUpdated}.
 *
 * Naming follows the hub convention (EventCatalogTest): {domain}.{subject}.
 * {action} with single-token segments — the domain segment is the folder
 * name lowercased, so BoardMeeting → `boardmeeting`.
 */
class BoardMeetingCreated extends BaseAuditEvent
{
    public function __construct(
        private readonly BoardMeeting $meeting,
    ) {}

    public function eventName(): string
    {
        return 'boardmeeting.created';
    }

    public function category(): string
    {
        return 'boardmeeting';
    }

    public function subject(): ?array
    {
        return [
            'type' => 'board-meeting',
            'id' => $this->meeting->getKey(),
        ];
    }

    public function description(): ?string
    {
        return "Board meeting {$this->meeting->getKey()} created manually";
    }

    /**
     * @return array{old: list<never>, new: array{held_on_jalali: string, sequence: int, title: string|null, minutes: string|null, attendees: list<array{name: string, role: string, is_present: bool}>}}
     */
    public function changes(): ?array
    {
        return [
            'old' => [],
            'new' => [
                'held_on_jalali' => $this->meeting->held_on_jalali,
                'sequence' => $this->meeting->sequence,
                'title' => $this->meeting->title,
                'minutes' => $this->meeting->minutes,
                'attendees' => array_map(
                    fn ($attendee) => $attendee->toArray(),
                    $this->meeting->attendees,
                ),
            ],
        ];
    }
}
