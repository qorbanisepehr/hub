import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
    isRichTextDocumentEmpty,
    richTextFromPlain,
    type RichTextDocument,
} from "@/components/rich-text/rich-text-model";
import { JalaliDatePicker } from "@/components/ui/jalali-date-picker";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { usePermission } from "@/features/auth/components/permission-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import { jalaliFromIso } from "@/lib/jalali";
import { useAttachTags } from "@/features/tags/hooks";
import { useCreateBoardMeeting } from "../hooks";
import { MeetingFormFields } from "./meeting-form-fields";
import type { BoardMeetingAttendeeDto } from "../types";

/**
 * Filing a meeting by hand (table 7.2) — the one row that enters the
 * registry with no source behind it.
 *
 * The registry key is typed here and nowhere else: the Jalali day the
 * archive files the meeting under, plus which meeting of that day it is.
 * After the save neither is editable again — the key is the row's
 * identity, and a meeting that was filed under the wrong day is a new
 * row, not an edited one — which is why this dialog asks for them
 * upfront and the edit dialog never does.
 *
 * The human columns are the shared {@see MeetingFormFields}: one form,
 * one contract, one validation copy, two entry points. The row is born
 * locked against the next sync, exactly as the endpoint stamps it, so
 * the description says so — a person should know what kind of row they
 * are making before they make it, not after the first sync runs.
 */
export function MeetingCreateDialog({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const canUpdate = usePermission([PERMISSIONS.BOARD_MEETING_UPDATE]);
    // The tag picker inside the shared field group hides without it, and
    // the save below needs the same answer to know whether a tag write
    // follows the create at all.
    const canManageTags = usePermission([PERMISSIONS.TAG_MANAGE]);

    const create = useCreateBoardMeeting();
    const attach = useAttachTags();

    // The picked day as the Gregorian ISO the shared date picker speaks;
    // the Jalali registry key is derived from it on save. Sequence is
    // kept as text so a half-typed «۲» never becomes a silent 2.
    const [heldOnIso, setHeldOnIso] = useState<string | null>(null);
    const [sequence, setSequence] = useState("1");
    const [draftTitle, setDraftTitle] = useState("");
    const [minutesSeed, setMinutesSeed] = useState<RichTextDocument>(() =>
        richTextFromPlain(""),
    );
    const [draftMinutes, setDraftMinutes] = useState<RichTextDocument | null>(
        null,
    );
    const [draftAttendees, setDraftAttendees] = useState<
        BoardMeetingAttendeeDto[]
    >([]);
    const [draftTags, setDraftTags] = useState<string[]>([]);

    // A cancel really discards, and a second open starts clean.
    useEffect(() => {
        if (open) {
            setHeldOnIso(null);
            setSequence("1");
            setDraftTitle("");
            setMinutesSeed(richTextFromPlain(""));
            setDraftMinutes(null);
            setDraftAttendees([]);
            setDraftTags([]);
        }
    }, [open]);

    const isPending = create.isPending || attach.isPending;

    function save() {
        // The registry key first: a day the picker never would have
        // emitted, or a sequence that is not a whole number, is refused
        // here with the row named — the endpoint would say the same
        // thing less helpfully.
        const key = heldOnIso ? jalaliFromIso(heldOnIso) : null;

        if (key === null) {
            toast.error(t("boardMeetings.create.dateMissing"));
            return;
        }

        const seq = Number(sequence);

        if (!Number.isInteger(seq) || seq < 1) {
            toast.error(t("boardMeetings.create.sequenceInvalid"));
            return;
        }

        const title = draftTitle.trim();

        if (title === "") {
            toast.error(t("boardMeetings.create.titleMissing"));
            return;
        }

        const emptyRow = draftAttendees.findIndex(
            (row) => row.name.trim() === "",
        );
        if (emptyRow !== -1) {
            toast.error(
                t("boardMeetings.edit.attendeeNameMissing", {
                    n: (emptyRow + 1).toLocaleString("fa-IR"),
                }),
            );
            return;
        }

        // Content first, then tags — the same sequencing and for the same
        // reasons as the edit dialog: separate permissions, separate
        // resources, and a failure that never leaves the person unsure
        // which half saved. The tag write needs the row the create just
        // made, so it can only follow it.
        void create
            .mutateAsync({
                held_on_jalali: key.jalali,
                sequence: seq,
                title,
                minutes: null,
                minutes_rich: isRichTextDocumentEmpty(draftMinutes)
                    ? null
                    : draftMinutes,
                attendees: draftAttendees.map((row) => ({
                    ...row,
                    name: row.name.trim(),
                })),
            })
            .then((meeting) =>
                draftTags.length === 0 || !canManageTags
                    ? undefined
                    : attach.mutateAsync({
                          taggable_type: "board-meeting",
                          taggable_id: meeting.id,
                          slugs: draftTags,
                      }),
            )
            .then(() => onOpenChange(false))
            .catch(() => {
                // The mutations' own handlers already said what failed; the
                // dialog stays open so the person's draft survives a retry.
            });
    }

    return (
        <ResponsiveDialog
            open={open}
            onOpenChange={onOpenChange}
            size="2xl"
            title={t("boardMeetings.create.title")}
            description={t("boardMeetings.create.description")}
            footer={
                <>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        {t("common.cancel")}
                    </Button>
                    <Button
                        onClick={save}
                        // The toolbar action that opens this dialog is already
                        // permission-gated, but the check is kept here as
                        // well: a permission can be revoked while the dialog
                        // is open, and the save must refuse rather than rely
                        // on the button that opened it having been allowed.
                        disabled={isPending || !canUpdate}
                    >
                        {isPending
                            ? t("boardMeetings.create.saving")
                            : t("boardMeetings.create.save")}
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto] sm:items-start">
                    <Field>
                        <FieldLabel htmlFor="meeting-held-on">
                            {t("boardMeetings.create.dateLabel")}
                        </FieldLabel>
                        <JalaliDatePicker
                            id="meeting-held-on"
                            value={heldOnIso}
                            onChange={setHeldOnIso}
                        />
                        <FieldDescription>
                            {t("boardMeetings.create.dateHint")}
                        </FieldDescription>
                    </Field>
                    <Field className="sm:w-32">
                        <FieldLabel htmlFor="meeting-sequence">
                            {t("boardMeetings.create.sequenceLabel")}
                        </FieldLabel>
                        <Input
                            id="meeting-sequence"
                            type="number"
                            min={1}
                            step={1}
                            inputMode="numeric"
                            value={sequence}
                            onChange={(event) =>
                                setSequence(event.target.value)
                            }
                        />
                        <FieldDescription>
                            {t("boardMeetings.create.sequenceHint")}
                        </FieldDescription>
                    </Field>
                </div>

                <MeetingFormFields
                    title={draftTitle}
                    onTitleChange={setDraftTitle}
                    minutesSeed={minutesSeed}
                    onMinutesChange={setDraftMinutes}
                    attendees={draftAttendees}
                    onAttendeesChange={setDraftAttendees}
                    tags={draftTags}
                    onTagsChange={setDraftTags}
                />
            </div>
        </ResponsiveDialog>
    );
}
