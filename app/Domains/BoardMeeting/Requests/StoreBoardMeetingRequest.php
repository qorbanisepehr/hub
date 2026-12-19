<?php

namespace App\Domains\BoardMeeting\Requests;

use App\Domains\BoardMeeting\Enums\AttendeeRole;
use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Support\External\PersianDateTime;
use App\Support\Text\RichTextDocument;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * HTTP boundary for POST /api/board-meetings — the manual meeting
 * (table 7.2, review §4-1).
 *
 * The registry key is typed by a person exactly once, here: `held_on_jalali`
 * (the day the archive files the meeting under) plus `sequence` (which
 * meeting of that day). The Gregorian `held_on` is derived from the key by
 * the same converter the Farzin extractor uses, so the two columns can
 * never disagree — the request does not accept a Gregorian date at all.
 *
 * The human columns (`title`, `minutes`, `attendees`) are validated exactly
 * like PUT: one shared contract, so the create form and the edit form are
 * the same form in both directions. `title` is required here and nullable
 * on update because a row must be born nameable, while a synced row may
 * have arrived without a name and a person may later clear their own.
 *
 * Registry columns beyond the key (`agenda`, `provenance`) are not part of
 * the contract: a manual meeting owns none of them until the day a source
 * sync converges onto the same key, which is the existing locked-row
 * behaviour and needs no new rule here.
 */
class StoreBoardMeetingRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Capability check is delegated to the permission middleware.
        return true;
    }

    /**
     * @return array<string, array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'held_on_jalali' => ['required', 'string', 'regex:/^\d{4}-\d{2}-\d{2}$/'],
            'sequence' => ['required', 'integer', 'min:1', 'max:999'],
            'title' => ['required', 'string', 'max:255'],
            'minutes' => ['sometimes', 'nullable', 'string'],
            'minutes_rich' => ['sometimes', 'nullable', 'array', new RichTextDocument],
            'attendees' => ['sometimes', 'nullable', 'array', 'max:200'],
            'attendees.*.name' => ['required_with:attendees', 'string', 'max:255'],
            'attendees.*.role' => ['required_with:attendees', Rule::enum(AttendeeRole::class)],
            'attendees.*.is_present' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * The two checks a rule set cannot express:
     *
     * - the key must be a real Jalali day. ICU parses a nonexistent day by
     *   rolling it into the next month, so the only reliable check is the
     *   round trip the client's `jalaliInputToIso` already does — parse,
     *   convert back, compare. Same rule, same reason, both ends.
     * - the key must be free. The registry's identity is
     *   `(held_on_jalali, sequence)`, and a duplicate would collide with
     *   the unique index rather than answer with something a person can
     *   act on.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            // A shaped-but-unreal day is only catchable here, not by the
            // regex; a mis-shaped one already carries the regex's own
            // message, and piling a second on the same field says the
            // same thing twice.
            if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $this->heldOnJalali()) === 1
                && $this->heldOn() === null) {
                $validator->errors()->add(
                    'held_on_jalali',
                    __('board_meeting.manual.invalid_date'),
                );

                return;
            }

            if ($this->heldOn() === null) {
                return;
            }

            $taken = BoardMeeting::query()
                ->where('held_on_jalali', $this->heldOnJalali())
                ->where('sequence', (int) $this->input('sequence'))
                ->exists();

            if ($taken) {
                $validator->errors()->add(
                    'held_on_jalali',
                    __('board_meeting.manual.duplicate_key'),
                );
            }
        });
    }

    /** The registry key as typed, latin digits, `yyyy-MM-dd`. */
    public function heldOnJalali(): string
    {
        return (string) $this->string('held_on_jalali');
    }

    /**
     * The Gregorian canonical date for the typed key, or null when the key
     * is not a real day. Computed once per call so validation and the
     * controller share one definition of "valid".
     */
    public function heldOn(): ?CarbonImmutable
    {
        $key = $this->heldOnJalali();

        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $key) !== 1) {
            return null;
        }

        try {
            $date = PersianDateTime::parse($key);
        } catch (\InvalidArgumentException) {
            return null;
        }

        if ($date === null) {
            return null;
        }

        // Round trip: a rolled-over day parses but does not survive the
        // way back. Dashes are the key's shape; slashes are the
        // converter's.
        return str_replace('-', '/', $key) === PersianDateTime::toJalaliDate($date)
            ? $date
            : null;
    }
}
