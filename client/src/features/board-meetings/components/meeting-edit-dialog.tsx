import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import IconSparkles from "@tabler/icons-react/icons/IconSparkles";

import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Spinner } from "@/components/ui/spinner";
import {
    isRichTextDocumentEmpty,
    richTextFromPlain,
    type RichTextDocument,
    type RichTextImageMap,
} from "@/components/rich-text/rich-text-model";
import { usePermission } from "@/features/auth/components/permission-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import { useAttachTags, useMeetingTagSuggestion } from "@/features/tags/hooks";
import { useUpdateBoardMeeting } from "../hooks";
import { MeetingFormFields } from "./meeting-form-fields";
import { attendeesEqual } from "./meeting-attendees-editor";
import type { BoardMeetingAttendeeDto, BoardMeetingTagDto } from "../types";

/**
 * Editing a meeting's human-owned fields.
 *
 * One dialog rather than in-place fields, because the meeting's columns are
 * registry-owned and read-only-looking on purpose: a reader should not be able
 * to tell at a glance which of these a person may change. A single explicit
 * action says "this is the editable surface", and a cancel that really cancels
 * is worth more here than the convenience of typing straight into the page.
 *
 * Tags live here too rather than in a tab of their own. A tag is a facet of the
 * meeting, not a section of it: the question is "what is this meeting about",
 * which is the same question the title answers, and splitting the answer across
 * a tab and a dialog made a person hunt for the control. The registry columns
 * are not here, and neither is the summary — the AI writes that.
 *
 * Attendees close the set of human-owned columns: the editor is a
 * positional repeater (name, role, presence) saved as one payload — the
 * request has validated that shape since the beginning (ADR-011 D7), and
 * the write freezes the row against the next sync like every other human
 * edit.
 *
 * The field group itself lives in {@see MeetingFormFields}, shared with
 * the manual-create dialog — one contract, one form.
 */
export function MeetingEditDialog({
    open,
    onOpenChange,
    meetingId,
    title,
    minutes,
    minutesRich,
    attendees,
    tags,
    images,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    meetingId: string;
    title: string | null;
    minutes: string | null;
    /** The attached documents an image block may point at. */
    images?: RichTextImageMap;
    /** The stored tree; `minutes` is its projection and the fallback seed. */
    minutesRich: RichTextDocument | null;
    attendees: BoardMeetingAttendeeDto[];
    tags: BoardMeetingTagDto[];
}) {
    const canUpdate = usePermission([PERMISSIONS.BOARD_MEETING_UPDATE]);
    // Tagging is its own permission, separate from editing the meeting: the
    // taxonomy is shared across every domain, so who may extend it is not
    // the same question as who may fix a typo in a title. The picker inside
    // the shared field group hides without it; the save still needs the
    // answer here, to know whether there is a tag write to make at all.
    const canManageTags = usePermission([PERMISSIONS.TAG_MANAGE]);

    const update = useUpdateBoardMeeting(meetingId);
    const attach = useAttachTags();

    const [draftTitle, setDraftTitle] = useState(title ?? "");
    // Which tree the editor opens with, and what it holds now. The baseline is
    // the seed the dialog opened with, so "did the content change?" compares
    // the same shape the save sends — a formatting-only edit counts.
    const [minutesSeed, setMinutesSeed] = useState<RichTextDocument>(() =>
        minutesRich ?? richTextFromPlain(minutes),
    );
    const [draftMinutes, setDraftMinutes] = useState<RichTextDocument | null>(
        null,
    );
    const minutesBaseline = useRef<string | null>(null);
    const [draftAttendees, setDraftAttendees] = useState<
        BoardMeetingAttendeeDto[]
    >(attendees);
    const [draftTags, setDraftTags] = useState<string[]>(
        tags.map((tag) => tag.slug),
    );

    /*
     * The suggestion run (T10 / دور ۳): the model reads the meeting against
     * the vocabulary on a worker; what comes back is pre-ticked beside
     * what the meeting already carries, and the chips' × is the opt-out.
     * The run writes nothing — the save below is the only write, which is
     * why the toast says «بازبینی کنید» rather than «ذخیره شد».
     */
    const suggestion = useMeetingTagSuggestion(meetingId, (suggested) => {
        const next = [...draftTags];

        for (const tag of suggested) {
            if (!next.includes(tag.slug)) {
                next.push(tag.slug);
            }
        }

        setDraftTags(next);

        toast.info(
            t("boardMeetings.tags.suggestionToast", {
                n: suggested.length.toLocaleString("fa-IR"),
            }),
        );
    });

    // Re-seed whenever the dialog opens, so a cancel really discards and a
    // second open does not show the previous attempt.
    useEffect(() => {
        if (open) {
            const seed = minutesRich ?? richTextFromPlain(minutes);

            setDraftTitle(title ?? "");
            setMinutesSeed(seed);
            setDraftMinutes(null);
            // The seed is what the save compares against: the editor does not
            // report its initial tree, so waiting for a first onChange would
            // make the first edit match itself and never save.
            minutesBaseline.current = JSON.stringify(seed);
            setDraftAttendees(attendees.map((row) => ({ ...row })));
            setDraftTags(tags.map((tag) => tag.slug));
        }
    }, [open, title, minutes, minutesRich, attendees, tags]);

    const isPending = update.isPending || attach.isPending;

    // The two writes are separate endpoints because they are separate
    // permissions and separate resources. Sequencing them — content first, then
    // tags — keeps a failure from leaving the person unsure which half saved,
    // and the tag write only runs when the tagging actually changed.
    function save() {
        // A row with no name is a typo, not a policy question: refuse it
        // here, with the row named, instead of letting the request answer
        // with a 422 that does not say which row.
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

        const attendeesChanged = !attendeesEqual(draftAttendees, attendees);
        // A tree that matches the one the dialog opened with is not an edit —
        // that is what keeps opening a legacy row from freezing it. A
        // formatting-only change does differ, and freezes it on purpose.
        const minutesChanged =
            draftMinutes !== null &&
            minutesBaseline.current !== null &&
            JSON.stringify(draftMinutes) !== minutesBaseline.current;
        const contentChanged =
            draftTitle !== (title ?? "") || minutesChanged || attendeesChanged;

        const next = contentChanged
            ? update.mutateAsync({
                  title: draftTitle.trim() === "" ? null : draftTitle.trim(),
                  ...(minutesChanged
                      ? {
                            minutes: null,
                            minutes_rich: isRichTextDocumentEmpty(draftMinutes)
                                ? null
                                : draftMinutes,
                        }
                      : {}),
                  ...(attendeesChanged
                      ? {
                            attendees: draftAttendees.map((row) => ({
                                ...row,
                                name: row.name.trim(),
                            })),
                        }
                      : {}),
              })
            : Promise.resolve();

        void next
            .then(() => {
                const current = tags.map((tag) => tag.slug);
                const same =
                    current.length === draftTags.length &&
                    current.every((slug) => draftTags.includes(slug));

                return same || !canManageTags
                    ? undefined
                    : attach.mutateAsync({
                          taggable_type: "board-meeting",
                          taggable_id: meetingId,
                          slugs: draftTags,
                      });
            })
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
            title={t("boardMeetings.edit.title")}
            description={t("boardMeetings.edit.description")}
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
                        // The header action that opens this dialog is already
                        // permission-gated, but the check is kept here as well:
                        // a permission can be revoked while the dialog is open,
                        // and the save must refuse rather than rely on the
                        // button that opened it having been allowed.
                        disabled={isPending || !canUpdate}
                    >
                        {isPending ? t("boardMeetings.edit.saving") : t("boardMeetings.edit.save")}
                    </Button>
                </>
            }
        >
            <MeetingFormFields
                title={draftTitle}
                onTitleChange={setDraftTitle}
                minutesSeed={minutesSeed}
                onMinutesChange={setDraftMinutes}
                attendees={draftAttendees}
                onAttendeesChange={setDraftAttendees}
                tags={draftTags}
                onTagsChange={setDraftTags}
                knownTags={tags}
                images={images}
                tagExtras={
                    <div className="mt-2 flex flex-col items-start gap-1">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={suggestion.start}
                            disabled={suggestion.suggesting}
                        >
                            {suggestion.suggesting ? (
                                <Spinner />
                            ) : (
                                <IconSparkles data-icon="inline-start" />
                            )}
                            {suggestion.suggesting
                                ? t("boardMeetings.tags.suggesting")
                                : t("boardMeetings.tags.suggestAction")}
                        </Button>
                        {suggestion.step !== null &&
                            suggestion.step.total > 1 && (
                                <p className="text-muted-foreground text-xs">
                                    {t("boardMeetings.tags.suggestStep", {
                                        index: suggestion.step.index.toLocaleString(
                                            "fa-IR",
                                        ),
                                        total: suggestion.step.total.toLocaleString(
                                            "fa-IR",
                                        ),
                                    })}
                                </p>
                            )}
                    </div>
                }
            />
        </ResponsiveDialog>
    );
}
