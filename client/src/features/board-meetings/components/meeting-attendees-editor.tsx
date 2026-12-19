import IconPlus from "@tabler/icons-react/icons/IconPlus";
import IconX from "@tabler/icons-react/icons/IconX";

import { RepeaterEmptyState } from "@/components/shared/repeater-empty-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { t } from "@/lib/i18n";
import type { BoardMeetingAttendeeDto } from "../types";

/**
 * The roles `AttendeeRole` accepts, in display order. The labels mirror the
 * print vocabulary (`board_meeting.print.roles.*`) so the dialog and the
 * exported sheet never call the same person two different things.
 */
const ATTENDEE_ROLES = [
    "chair",
    "member",
    "secretary",
    "observer",
    "guest",
] as const;

type AttendeeRole = (typeof ATTENDEE_ROLES)[number];

/** `UpdateBoardMeetingRequest` caps the list at 200 rows. */
const MAX_ATTENDEES = 200;

const ROLE_LABELS: Record<AttendeeRole, string> = {
    chair: t("boardMeetings.edit.roles.chair"),
    member: t("boardMeetings.edit.roles.member"),
    secretary: t("boardMeetings.edit.roles.secretary"),
    observer: t("boardMeetings.edit.roles.observer"),
    guest: t("boardMeetings.edit.roles.guest"),
};

/** Value→label map for the closed Select trigger (Base UI `items` contract). */
const ROLE_LABEL_ITEMS: Record<string, string> = Object.fromEntries(
    ATTENDEE_ROLES.map((role) => [role, ROLE_LABELS[role]]),
);

/** Whether two attendance lists carry the same people in the same state. */
export function attendeesEqual(
    a: BoardMeetingAttendeeDto[],
    b: BoardMeetingAttendeeDto[],
): boolean {
    return (
        a.length === b.length &&
        a.every((row, index) => {
            const other = b[index];
            return (
                other !== undefined &&
                row.name === other.name &&
                row.role === other.role &&
                row.is_present === other.is_present
            );
        })
    );
}

/** A blank row: a member who was there — the common case on an attendance form. */
function newAttendee(): BoardMeetingAttendeeDto {
    return { name: "", role: "member", is_present: true };
}

/**
 * Editing a meeting's attendance list — the human-owned column the edit
 * dialog used to skip. The backend has accepted this payload since the
 * beginning (ADR-011 D7: the request validates it, the model's cast converts
 * it); only the writing surface was missing.
 *
 * Rows have no identity beyond position: the source seeds a plain list and
 * the payload carries no ids, so the editor works positionally — add
 * appends, remove splices, and the save sends the whole list. A row keeps
 * the backend's rules in mind: a non-empty name, a role from the enum, and
 * the 200-row cap.
 */
export function MeetingAttendeesEditor({
    value,
    onChange,
}: {
    value: BoardMeetingAttendeeDto[];
    onChange: (next: BoardMeetingAttendeeDto[]) => void;
}) {
    const canAdd = value.length < MAX_ATTENDEES;

    function patch(index: number, changes: Partial<BoardMeetingAttendeeDto>) {
        onChange(
            value.map((row, i) => (i === index ? { ...row, ...changes } : row)),
        );
    }

    return (
        <div className="space-y-2">
            {value.length === 0 && (
                <RepeaterEmptyState
                    message={t("boardMeetings.edit.attendeesEmpty")}
                />
            )}

            {value.map((attendee, index) => {
                const rowNo = (index + 1).toLocaleString("fa-IR");

                return (
                    <div
                        // oxlint-disable-next-line react/no-array-index-key -- attendance rows have no identity but position; the payload is the whole list
                        key={index}
                        className="flex flex-wrap items-center gap-2"
                    >
                        <Input
                            value={attendee.name}
                            onChange={(event) =>
                                patch(index, { name: event.target.value })
                            }
                            placeholder={t(
                                "boardMeetings.edit.attendeeNamePlaceholder",
                            )}
                            aria-label={t(
                                "boardMeetings.edit.attendeeNameLabel",
                                { n: rowNo },
                            )}
                            className="min-w-40 flex-1"
                        />
                        <Select
                            items={ROLE_LABEL_ITEMS}
                            value={attendee.role}
                            onValueChange={(next) => {
                                if (next !== null) {
                                    patch(index, { role: next });
                                }
                            }}
                        >
                            <SelectTrigger
                                size="sm"
                                className="w-32"
                                aria-label={t(
                                    "boardMeetings.edit.attendeeRoleLabel",
                                    { n: rowNo },
                                )}
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    {ATTENDEE_ROLES.map((role) => (
                                        <SelectItem key={role} value={role}>
                                            {ROLE_LABELS[role]}
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                        <Field orientation="horizontal" className="w-auto">
                            <Checkbox
                                checked={attendee.is_present}
                                onCheckedChange={(checked) =>
                                    patch(index, {
                                        is_present: checked === true,
                                    })
                                }
                                aria-label={t(
                                    "boardMeetings.edit.attendeePresentAria",
                                    { n: rowNo },
                                )}
                            />
                            <FieldLabel className="font-normal">
                                {t("boardMeetings.edit.attendeePresent")}
                            </FieldLabel>
                        </Field>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() =>
                                onChange(value.filter((_, i) => i !== index))
                            }
                            aria-label={t(
                                "boardMeetings.edit.removeAttendeeRow",
                            )}
                        >
                            <IconX className="size-4" />
                        </Button>
                    </div>
                );
            })}

            {canAdd && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onChange([...value, newAttendee()])}
                >
                    <IconPlus className="size-4 ms-1" />
                    {t("boardMeetings.edit.addAttendee")}
                </Button>
            )}
        </div>
    );
}
