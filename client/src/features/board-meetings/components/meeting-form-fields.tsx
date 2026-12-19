import { useState, type ReactNode } from "react";
import IconPlus from "@tabler/icons-react/icons/IconPlus";
import IconTag from "@tabler/icons-react/icons/IconTag";
import { toast } from "sonner";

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
import { Skeleton } from "@/components/ui/skeleton";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import {
    richTextCharCount,
    type RichTextDocument,
    type RichTextImageMap,
} from "@/components/rich-text/rich-text-model";
import { usePermission } from "@/features/auth/components/permission-guard";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { PERMISSIONS } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import { getApiError } from "@/lib/error-utils";
import {
    useCreateTag,
    useNearTags,
    useTagOptions,
} from "@/features/tags/hooks";
import { nearRelationLabel } from "@/features/tags/near-relation";
import type { NearTagDto } from "@/features/tags/types";
import { TagBadge } from "@/features/tags/components/tag-badge";
import {
    MeetingAttendeesEditor,
} from "./meeting-attendees-editor";
import type { BoardMeetingAttendeeDto, BoardMeetingTagDto } from "../types";

/**
 * Mirror of the backend's TagService::slugify, so an inline-created tag
 * (F10 / table 7.5) lands under the key the vocabulary would have derived
 * anyway: lowercase, separators collapsed to a single dash, anything the
 * slug rule does not allow becomes a dash, edges trimmed.
 */
function slugifyTag(value: string): string {
    return value
        .trim()
        .toLowerCase()
        .replace(/[\s\-_]+/gu, "-")
        .replace(/[^\p{Script=Arabic}\p{Script=Latin}\p{Number}_-]+/gu, "-")
        .replace(/-+/g, "-")
        .replace(/^-+|-+$/g, "");
}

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
    minutesSeed,
    onMinutesChange,
    attendees,
    onAttendeesChange,
    tags,
    onTagsChange,
    knownTags,
    images,
    tagExtras,
}: {
    title: string;
    onTitleChange: (value: string) => void;
    /** The document the editor opens with; changes come back as a whole tree. */
    minutesSeed: RichTextDocument;
    onMinutesChange: (document: RichTextDocument) => void;
    attendees: BoardMeetingAttendeeDto[];
    onAttendeesChange: (rows: BoardMeetingAttendeeDto[]) => void;
    /** Selected slugs; the caller seeds them and submits them itself. */
    tags: string[];
    onTagsChange: (slugs: string[]) => void;
    /** Tags already on the row, so a create form can prename a chip the
     * options list has not loaded yet, and an edit form never loses the
     * name of a tag that was deleted from the vocabulary meanwhile. */
    knownTags?: BoardMeetingTagDto[];
    /** The meeting's attached documents, insertable into the minutes. */
    images?: RichTextImageMap;
    /** An extra control under the tag picker (the edit dialog's suggestion
     * run). Absent in the create dialog, where no row exists to suggest
     * for — a control with no referent is not honest UI. */
    tagExtras?: ReactNode;
}) {
    // The counter is the editor's own measure of visible characters; it is
    // presentation, so it stays here rather than travelling to the dialog.
    // Seeded from the document so a freshly opened dialog does not say 0.
    const [minutesChars, setMinutesChars] = useState(() =>
        richTextCharCount(minutesSeed),
    );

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
    const colorBySlug = new Map(options.map((tag) => [tag.slug, tag.color]));

    /*
     * F10 / table 7.5 — create a tag without leaving the meeting dialog,
     * the review's biggest tagging friction. The derived slug mirrors the
     * backend's TagService::slugify so the tag lands under the key the
     * vocabulary would have chosen anyway.
     */
    const [newTagName, setNewTagName] = useState("");
    const createTag = useCreateTag();

    // The near-miss check follows what is being typed, debounced, and
    // stays quiet about slugs the meeting already carries — a hint that
    // offers what is already chosen is not a hint.
    const debouncedNewName = useDebouncedValue(newTagName, 300);
    const { data: nearMatches } = useNearTags(debouncedNewName);
    const nearNewTags = (nearMatches ?? []).filter(
        (match) => !tags.includes(match.slug),
    );

    function addNewTag() {
        const name = newTagName.trim();
        const slug = slugifyTag(name);

        if (name === "" || slug === "") {
            return;
        }

        createTag.mutate(
            { name, slug },
            {
                onSuccess: () => {
                    onTagsChange([...tags, slug]);
                    setNewTagName("");
                    toast.success(
                        t("boardMeetings.tags.inlineCreatedToast", { name }),
                    );
                },
                onError: (error) =>
                    toast.error(
                        getApiError(error) ?? t("tags.createError"),
                    ),
            },
        );
    }

    /*
     * T10 / دور ۱ — the inline create field's own answer to "this tag
     * exists": one click selects the existing tag instead of creating a
     * twin, and the typed name is cleared. The person still decides —
     * the hint sits beside the create button, not in front of it.
     */
    function useExistingTag(match: NearTagDto) {
        onTagsChange([...tags, match.slug]);
        setNewTagName("");
        toast.info(t("tags.near.usedToast", { name: match.name }));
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
                <FieldLabel>{t("boardMeetings.sections.minutes")}</FieldLabel>
                <RichTextEditor
                    value={minutesSeed}
                    onChange={(document, visible) => {
                        setMinutesChars(visible);
                        onMinutesChange(document);
                    }}
                    placeholder={t("boardMeetings.richText.placeholder")}
                    ariaLabel={t("boardMeetings.richText.editorLabel")}
                    images={images}
                />
                <FieldDescription>
                    {t("boardMeetings.edit.charCount", {
                        n: minutesChars.toLocaleString("fa-IR"),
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
                                            <span className="flex items-center gap-2">
                                                {tag.color ? (
                                                    <span
                                                        aria-hidden
                                                        className="size-2 shrink-0 rounded-full"
                                                        style={{
                                                            backgroundColor:
                                                                tag.color,
                                                        }}
                                                    />
                                                ) : null}
                                                {tag.name}
                                            </span>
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
                            tags.map((slug) => {
                                const chipColor =
                                    colorBySlug.get(slug) ??
                                    knownTags?.find((k) => k.slug === slug)
                                        ?.color ??
                                    null;
                                const chipName =
                                    nameBySlug.get(slug) ?? slug;

                                return (
                                    <TagBadge
                                        key={slug}
                                        name={chipName}
                                        color={chipColor}
                                        onRemove={() =>
                                            onTagsChange(
                                                tags.filter(
                                                    (s) => s !== slug,
                                                ),
                                            )
                                        }
                                        removeLabel={t(
                                            "boardMeetings.tags.removeOne",
                                            { name: chipName },
                                        )}
                                    />
                                );
                            })
                        ) : (
                            <span className="text-muted-foreground text-sm">
                                {t("boardMeetings.tags.noneSelected")}
                            </span>
                        )}
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                        <Input
                            value={newTagName}
                            onChange={(event) =>
                                setNewTagName(event.target.value)
                            }
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    addNewTag();
                                }
                            }}
                            placeholder={t(
                                "boardMeetings.tags.inlineCreatePlaceholder",
                            )}
                            className="h-8 flex-1"
                        />
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={addNewTag}
                            disabled={
                                createTag.isPending || newTagName.trim() === ""
                            }
                        >
                            <IconPlus data-icon="inline-start" />
                            {t("boardMeetings.tags.inlineCreateAction")}
                        </Button>
                    </div>
                    {nearNewTags.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className="text-muted-foreground text-xs">
                                {t("tags.near.title")}
                            </span>
                            {nearNewTags.map((match) => (
                                <button
                                    key={match.slug}
                                    type="button"
                                    onClick={() => useExistingTag(match)}
                                    title={nearRelationLabel(match.relation)}
                                    className="cursor-pointer"
                                >
                                    <TagBadge
                                        name={match.name}
                                        color={match.color}
                                    />
                                </button>
                            ))}
                        </div>
                    )}
                    {tagExtras}
                    <FieldDescription>
                        {t("boardMeetings.tags.editHint")}
                    </FieldDescription>
                </Field>
            )}
        </FieldGroup>
    );
}
