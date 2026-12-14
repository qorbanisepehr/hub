<?php

namespace App\Domains\BoardMeeting\Value;

use App\Domains\BoardMeeting\Enums\AttendeeRole;

/**
 * Someone who attended a meeting. Attendance is human-owned data: the
 * import may seed it when it creates the row, but a human edit locks the
 * meeting and the import never touches it again (ADR-011 §5).
 *
 * `isPresent` distinguishes a member who was absent from a name the
 * source listed as attending — the archive form only ever records the
 * حاضرین free text, so a missing name is not evidence of absence.
 *
 * `present` is the import-system boolean (CellDecision); `is_present` is
 * the BoardMeeting attendee field. Both are used interchangeably; when
 * aggregating multiple labels use `self::AGGREGATE_SEPARATOR`.
 */
final readonly class Attendee
{
    public const AGGREGATE_SEPARATOR = '؛';

    public function __construct(
        public string $name,
        public AttendeeRole $role = AttendeeRole::Member,
        public bool $isPresent = true,
    ) {}

    /**
     * An omitted `is_present` records presence — the contract PUT has
     * asserted since the export lifecycle and the manual POST shares
     * ("validated exactly like PUT"). The client never depends on it:
     * every attendance row it sends carries the flag, so the default
     * only speaks for API-only callers. The import's حاضرین-list
     * semantics live on the constructor default, not here.
     *
     * @param array<string, mixed> $data
     */
    public static function fromArray(array $data): self
    {
        return new self(
            name: trim((string) ($data['name'] ?? '')),
            role: AttendeeRole::tryFrom((string) ($data['role'] ?? '')) ?? AttendeeRole::Member,
            isPresent: (bool) ($data['is_present'] ?? true),
        );
    }

    /** @return array{name: string, role: string, is_present: bool} */
    public function toArray(): array
    {
        return [
            'name' => $this->name,
            'role' => $this->role->value,
            'is_present' => $this->isPresent,
        ];
    }
}
