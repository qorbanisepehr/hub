import { useEffect, useState } from "react";
import IconGitMerge from "@tabler/icons-react/icons/IconGitMerge";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getApiError, getApiErrorStatus } from "@/lib/error-utils";
import { t } from "@/lib/i18n";
import { useCreateTag, useNearTags, useUpdateTag } from "../hooks";
import type { NearTagDto, TagDto } from "../types";
import { nearRelationLabel } from "../near-relation";
import { TagBadge } from "./tag-badge";

/** The slug rule the backend enforces — mirrored client-side for UX. */
// Built from a string: TS's regex type-checker does not know Script property
// names (\p{Arabic}/\p{Latin}) even though the runtime accepts them.
const SLUG_PATTERN = new RegExp("^[\\p{Script=Arabic}\\p{Script=Latin}\\p{Number}_-]+$", "u");

interface TagEditorDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;

    /** The tag being renamed, or null when creating. */
    editing: TagDto | null;

    /**
     * The whole vocabulary (uncapped), so a name collision can be recognized
     * and answered with an offer to merge instead of a dead end.
     */
    allTagOptions: readonly TagDto[];

    /**
     * Hand the tag to the manual merge flow: `sourceSlug` disappears into
     * `canonicalSlug` (null = let the person pick the target).
     */
    onMergeInto: (sourceSlug: string, canonicalSlug: string | null) => void;

    /**
     * Create mode's answer to "this tag already exists": the dialog switches
     * to editing the existing tag instead of losing the person's intent in a
     * 422. Handed the near match, so the parent can resolve the full row it
     * already holds.
     */
    onUseExisting?: (match: NearTagDto) => void;
}

/**
 * Create / rename a tag. The name and slug state lives here: it is the
 * dialog's own scratch space, reset from `editing` each time it opens.
 */
export function TagEditorDialog({
    open,
    onOpenChange,
    editing,
    allTagOptions,
    onMergeInto,
    onUseExisting,
}: TagEditorDialogProps) {
    const [name, setName] = useState("");
    const [slug, setSlug] = useState("");
    // The presentation layer (F10 / د2-A): null = no color chosen, the
    // swatch then shows a neutral placeholder until one is.
    const [color, setColor] = useState<string | null>(null);
    const [description, setDescription] = useState("");

    const create = useCreateTag();
    const update = useUpdateTag();

    // The near-miss check follows what is being typed, debounced — a
    // keystroke is not a question yet. The tag being edited is excluded
    // downstream: a tag always twins with itself.
    const debouncedName = useDebouncedValue(name, 300);
    const { data: nearMatches } = useNearTags(debouncedName);
    const near = (nearMatches ?? []).filter(
        (match) => match.slug !== editing?.slug,
    );

    const pickExisting = (match: NearTagDto) => {
        if (editing) {
            // Renaming into a tag that already exists is a merge, not an
            // overwrite: hand it to the flow that moves attachments and
            // deletes the source honestly.
            onOpenChange(false);
            onMergeInto(editing.slug, match.slug);
            return;
        }

        onUseExisting?.(match);
    };

    useEffect(() => {
        if (open) {
            setName(editing?.name ?? "");
            setSlug(editing?.slug ?? "");
            setColor(editing?.color ?? null);
            setDescription(editing?.description ?? "");
        }
    }, [open, editing]);

    const slugValid = SLUG_PATTERN.test(slug);
    const saveDisabled =
        name.trim() === "" ||
        slug === "" ||
        !slugValid ||
        create.isPending ||
        update.isPending;

    const handleSave = () => {
        const trimmedDescription =
            description.trim() === "" ? null : description.trim();

        if (editing) {
            update.mutate(
                { id: editing.id, name: name.trim(), slug, color, description: trimmedDescription },
                {
                    onSuccess: () => onOpenChange(false),
                    // A name collision is a signal, not a dead end: the hub
                    // already carries that label, so the person most likely
                    // wants the two tags to become one. Send them straight to
                    // the merge dialog with the colliding tag pre-picked.
                    onError: (error) => {
                        const existing = allTagOptions.find(
                            (tag) =>
                                tag.name === name.trim() &&
                                tag.slug !== editing.slug,
                        );

                        if (getApiErrorStatus(error) === 422 && existing) {
                            toast.info(
                                t("tags.collisionPicked", {
                                    name: existing.name,
                                }),
                            );
                            onOpenChange(false);
                            onMergeInto(editing.slug, existing.slug);
                            return;
                        }

                        toast.error(
                            getApiError(error) ?? t("tags.saveError"),
                        );
                    },
                },
            );
        } else {
            create.mutate(
                { name: name.trim(), slug, color, description: trimmedDescription },
                {
                    onSuccess: () => onOpenChange(false),
                    onError: (error) =>
                        toast.error(
                            getApiError(error) ?? t("tags.createError"),
                        ),
                },
            );
        }
    };

    return (
        <ResponsiveDialog
            open={open} onOpenChange={onOpenChange}
            size="md"
            title={
                editing
                    ? t("tags.editor.editTitle")
                    : t("tags.editor.createTitle")
            }
            description={
                editing
                    ? t("tags.editor.editDescription")
                    : t("tags.editor.createDescription")
            }
            footer={
                <>
                    {editing && (
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => {
                                onOpenChange(false);
                                onMergeInto(editing.slug, null);
                            }}
                        >
                            <IconGitMerge className="size-4" />
                            {t("tags.editor.mergeInto")}
                        </Button>
                    )}
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        {t("common.cancel")}
                    </Button>
                    <Button
                        type="button"
                        onClick={handleSave}
                        disabled={saveDisabled}
                    >
                        {t("common.save")}
                    </Button>
                </>
            }
        >
            <div className="grid gap-4 py-2">
                <div className="grid gap-2">
                    <Label htmlFor="tag-name">
                        {t("tags.columns.name")}
                    </Label>
                    <Input
                        id="tag-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={t("tags.editor.namePlaceholder")}
                    />
                    {near.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-muted-foreground text-xs">
                                {t("tags.near.title")}
                            </span>
                            {near.map((match) => (
                                <button
                                    key={match.slug}
                                    type="button"
                                    onClick={() => pickExisting(match)}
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
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="tag-slug">
                        {t("tags.columns.slug")}
                    </Label>
                    <Input
                        id="tag-slug"
                        dir="ltr"
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        placeholder="project-soongon"
                    />
                    {slug !== "" && !slugValid && (
                        <p className="text-destructive text-xs">
                            {t("tags.editor.slugInvalid")}
                        </p>
                    )}
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="tag-color">
                        {t("tags.editor.colorLabel")}
                    </Label>
                    <div className="flex items-center gap-2">
                        {/* The native picker speaks the backend's exact
                            #RRGGBB contract; clear returns to "no color",
                            which the chips render as their default. */}
                        <Input
                            id="tag-color"
                            type="color"
                            dir="ltr"
                            className="h-9 w-14 cursor-pointer p-1"
                            value={color ?? "#71717a"}
                            onChange={(e) => setColor(e.target.value)}
                        />
                        {color && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setColor(null)}
                            >
                                {t("tags.editor.colorClear")}
                            </Button>
                        )}
                    </div>
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="tag-description">
                        {t("tags.editor.descriptionLabel")}
                    </Label>
                    <Textarea
                        id="tag-description"
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder={t("tags.editor.descriptionPlaceholder")}
                    />
                </div>
            </div>
        </ResponsiveDialog>
    );
}
