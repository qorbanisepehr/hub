import { IconHash, IconTag } from "@tabler/icons-react";

import { Badge } from "@/components/ui/badge";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { usePermission } from "@/features/auth/components/permission-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import { useTagOptions } from "@/features/tags/hooks";
import {
    MeetingAttendeesEditor,
} from "./meeting-attendees-editor";
import type { BoardMeetingAttendeeDto, BoardMeetingTagDto } from "../types";

/**
 * The human-owned half of a meeting, as one controlled field group —
 * title, minutes, attendees, tags. Shared by the edit dialog and the
 * manual-create dialog (table 7.2's «فرم مشترک برای DRY»): both write the
 * same columns under the same rules, so they ask for them once, here,
 * and each dialog only decides what happens around them — which key the
 * row is filed under, and which endpoint the save goes to.
 *
 * Tagging is its own permission, separate from editing the meeting: the
 * taxonomy is shared across every domain, so who may extend it is not
 * the same question as who may fix a typo in a title. The picker is
 * hidden from a person without it rather than disabled — they are not
 * failing to use it, they are answering a different question.
 */
export function MeetingFormFields({
    title,
    onTitleChange,
    minutes,
    onMinutesChange,
    attendees,
    onAttendeesChange,
    tags,
    onTagsChange,
    knownTags,
}: {
    title: string;
    onTitleChange: (value: string) => void;
    minutes: string;
    onMinutesChange: (value: string) => void;
    attendees: BoardMeetingAttendeeDto[];
    onAttendeesChange: (rows: BoardMeetingAttendeeDto[]) => void;
    /** Selected slugs; the caller seeds them and submits them itself. */
    tags: string[];
    onTagsChange: (slugs: string[]) => void;
    /** Tags already on the row, so a create form can prename a chip the
     * options list has not loaded yet, and an edit form never loses the
     * name of a tag that was deleted from the vocabulary meanwhile. */
    knownTags?: BoardMeetingTagDto[];
}) {
    // Tagging is its own permission, separate from editing the meeting: the
    // taxonomy is shared across every domain, so who may extend it is not
    // the same question as who may fix a typo in a title.
    const canManageTags = usePermission([PERMISSIONS.TAG_MANAGE]);
    const { data: options = [], isLoading: optionsLoading } =
        useTagOptions(undefined);

    // Options are the live vocabulary; knownTags are the row's own chips.
    // The map prefers the live name but keeps a known one alive even when
    // the tag is gone from the vocabulary — a deleted word is still what
    // this row said.
    const nameBySlug = new Map(options.map((tag) => [tag.slug, tag.name]));
    for (const tag of knownTags ?? []) {
        if (!nameBySlug.has(tag.slug)) {
            nameBySlug.set(tag.slug, tag.name);
        }
    }

    return (
        <FieldGroup>
            <Field>
                <FieldLabel htmlFor="meeting-title">
                    {t("boardMeetings.edit.titleLabel")}
                </FieldLabel>
                <Input
                    id="meeting-title"
                    value={title}
                    onChange={(event) => onTitleChange(event.target.value)}
                    placeholder={t("boardMeetings.edit.titlePlaceholder")}
                />
            </Field>

            <Field>
                <FieldLabel htmlFor="meeting-minutes">
                    {t("boardMeetings.sections.minutes")}
                </FieldLabel>
                <Textarea
                    id="meeting-minutes"
                    value={minutes}
                    onChange={(event) => onMinutesChange(event.target.value)}
                    rows={12}
                    className="font-normal"
                />
                <FieldDescription>
                    {t("boardMeetings.edit.charCount", {
                        n: minutes.length.toLocaleString("fa-IR"),
                    })}
                </FieldDescription>
            </Field>

            <Field>
                <FieldLabel>{t("boardMeetings.edit.attendeesLabel")}</FieldLabel>
                <MeetingAttendeesEditor
                    value={attendees}
                    onChange={onAttendeesChange}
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
                        value={tags}
                        onValueChange={onTagsChange}
                    >
                        <ComboboxInputGroup>
                            <ComboboxInput
                                placeholder={t(
                                    "boardMeetings.tags.addPlaceholder",
                                )}
                            />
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
                                                onTagsChange(
                                                    tags.includes(tag.slug)
                                                        ? tags.filter(
                                                              (s) =>
                                                                  s !== tag.slug,
                                                          )
                                                        : [
                                                              ...tags,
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
                        {tags.length > 0 ? (
                            tags.map((slug) => (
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
    );
}
