import { useEffect, useState } from "react";
import { IconHash, IconTag } from "@tabler/icons-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxInputGroup,
    ComboboxItem,
    ComboboxItemIndicator,
    ComboboxList,
} from "@/components/ui/combobox";
import {
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { usePermission } from "@/features/auth/components/permission-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import { useAttachTags, useTagOptions } from "@/features/tags/hooks";
import { useUpdateBoardMeeting } from "../hooks";
import {
    MeetingAttendeesEditor,
    attendeesEqual,
} from "./meeting-attendees-editor";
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
 */
export function MeetingEditDialog({
    open,
    onOpenChange,
    meetingId,
    title,
    minutes,
    attendees,
    tags,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    meetingId: string;
    title: string | null;
    minutes: string | null;
    attendees: BoardMeetingAttendeeDto[];
    tags: BoardMeetingTagDto[];
}) {
    const canUpdate = usePermission([PERMISSIONS.BOARD_MEETING_UPDATE]);
    // Tagging is its own permission, separate from editing the meeting: the
    // taxonomy is shared across every domain, so who may extend it is not the
    // same question as who may fix a typo in a title.
    const canManageTags = usePermission([PERMISSIONS.TAG_MANAGE]);

    const update = useUpdateBoardMeeting(meetingId);
    const attach = useAttachTags();
    const { data: options = [], isLoading: optionsLoading } =
        useTagOptions(undefined);

    const [draftTitle, setDraftTitle] = useState(title ?? "");
    const [draftMinutes, setDraftMinutes] = useState(minutes ?? "");
    const [draftAttendees, setDraftAttendees] = useState<
        BoardMeetingAttendeeDto[]
    >(attendees);
    const [draftTags, setDraftTags] = useState<string[]>(
        tags.map((tag) => tag.slug),
    );

    // Re-seed whenever the dialog opens, so a cancel really discards and a
    // second open does not show the previous attempt.
    useEffect(() => {
        if (open) {
            setDraftTitle(title ?? "");
            setDraftMinutes(minutes ?? "");
            setDraftAttendees(attendees.map((row) => ({ ...row })));
            setDraftTags(tags.map((tag) => tag.slug));
        }
    }, [open, title, minutes, attendees, tags]);

    const nameBySlug = new Map(options.map((tag) => [tag.slug, tag.name]));
    for (const tag of tags) {
        if (!nameBySlug.has(tag.slug)) {
            nameBySlug.set(tag.slug, tag.name);
        }
    }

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
        const contentChanged =
            draftTitle !== (title ?? "") ||
            draftMinutes !== (minutes ?? "") ||
            attendeesChanged;

        const next = contentChanged
            ? update.mutateAsync({
                  title: draftTitle.trim() === "" ? null : draftTitle.trim(),
                  minutes: draftMinutes.trim() === "" ? null : draftMinutes,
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
            <FieldGroup>
                <Field>
                    <FieldLabel htmlFor="meeting-title">{t("boardMeetings.edit.titleLabel")}</FieldLabel>
                    <Input
                        id="meeting-title"
                        value={draftTitle}
                        onChange={(event) => setDraftTitle(event.target.value)}
                        placeholder={t("boardMeetings.edit.titlePlaceholder")}
                    />
                </Field>

                <Field>
                    <FieldLabel htmlFor="meeting-minutes">{t("boardMeetings.sections.minutes")}</FieldLabel>
                    <Textarea
                        id="meeting-minutes"
                        value={draftMinutes}
                        onChange={(event) =>
                            setDraftMinutes(event.target.value)
                        }
                        rows={12}
                        className="font-normal"
                    />
                    <FieldDescription>
                        {t("boardMeetings.edit.charCount", {
                            n: draftMinutes.length.toLocaleString("fa-IR"),
                        })}
                    </FieldDescription>
                </Field>

                <Field>
                    <FieldLabel>{t("boardMeetings.edit.attendeesLabel")}</FieldLabel>
                    <MeetingAttendeesEditor
                        value={draftAttendees}
                        onChange={setDraftAttendees}
                    />
                    <FieldDescription>
                        {t("boardMeetings.edit.attendeesHint")}
                    </FieldDescription>
                </Field>

                {canManageTags && (
                    <Field>
                        <FieldLabel>
                            <span className="flex items-center gap-1.5">
                                <IconTag />
                                {t("boardMeetings.tags.label")}
                            </span>
                        </FieldLabel>
                        <Combobox
                            multiple
                            value={draftTags}
                            onValueChange={setDraftTags}
                        >
                            <ComboboxInputGroup>
                                <ComboboxInput placeholder={t("boardMeetings.tags.addPlaceholder")} />
                            </ComboboxInputGroup>
                            <ComboboxContent>
                                <ComboboxList>
                                    {optionsLoading ? (
                                        <div className="flex flex-col gap-1 p-1">
                                            <Skeleton className="h-6 w-full" />
                                            <Skeleton className="h-6 w-2/3" />
                                        </div>
                                    ) : (
                                        options.map((tag) => (
                                            <ComboboxItem
                                                key={tag.slug}
                                                value={tag.slug}
                                                onSelect={(event) => {
                                                    event.preventDefault();
                                                    setDraftTags((prev) =>
                                                        prev.includes(tag.slug)
                                                            ? prev.filter(
                                                                  (s) =>
                                                                      s !==
                                                                      tag.slug,
                                                              )
                                                            : [
                                                                  ...prev,
                                                                  tag.slug,
                                                              ],
                                                    );
                                                }}
                                            >
                                                {tag.name}
                                                <ComboboxItemIndicator />
                                            </ComboboxItem>
                                        ))
                                    )}
                                    <ComboboxEmpty>
                                        {t("boardMeetings.tags.noneFound")}
                                    </ComboboxEmpty>
                                </ComboboxList>
                            </ComboboxContent>
                        </Combobox>

                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {draftTags.length > 0 ? (
                                draftTags.map((slug) => (
                                    <Badge key={slug} variant="outline">
                                        <IconHash data-icon="inline-start" />
                                        {nameBySlug.get(slug) ?? slug}
                                    </Badge>
                                ))
                            ) : (
                                <span className="text-muted-foreground text-sm">
                                    {t("boardMeetings.tags.noneSelected")}
                                </span>
                            )}
                        </div>
                        <FieldDescription>
                            {t("boardMeetings.tags.editHint")}
                        </FieldDescription>
                    </Field>
                )}
            </FieldGroup>
        </ResponsiveDialog>
    );
}
