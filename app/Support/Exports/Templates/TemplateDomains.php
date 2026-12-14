<?php

namespace App\Support\Exports\Templates;

use App\Domains\BoardMeeting\Exports\BoardMeetingSheetExport;

/**
 * The domains whose documents are built from stored template files.
 *
 * The template library itself is domain-agnostic — a row is addressed by a
 * domain key a caller states — but "which domains actually have a
 * template-based export" is real knowledge, and before it had a home it
 * lived as a default and a whitelist inside the board-meeting controller
 * that happened to host the library's endpoints (review B8): the
 * controller was the library's tenant, not its owner.
 *
 * One home, read by everyone who needs the list — the store request that
 * validates an upload's domain, the read request that validates a
 * listing's, and the sheet export that owns the board-meeting key through
 * {@see BoardMeetingSheetExport::TEMPLATE_DOMAIN}.
 * The list is closed on purpose: a domain joins by exporting documents
 * from templates, not by being named here first.
 */
final class TemplateDomains
{
    /** The board-meeting sheet export — the domain the library grew out of. */
    public const BOARD_MEETING = 'boardmeeting';

    /**
     * Every domain that owns a template-based export.
     *
     * @return list<string>
     */
    public static function all(): array
    {
        return [
            self::BOARD_MEETING,
        ];
    }

    /**
     * The domain a read is about when the caller names none — the one the
     * library grew out of, kept for callers that never had to say.
     */
    public static function default(): string
    {
        return self::BOARD_MEETING;
    }
}
