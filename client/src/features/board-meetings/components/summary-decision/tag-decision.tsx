import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Field,
    FieldDescription,
    FieldLabel,
    FieldSet,
} from "@/components/ui/field";
import { t } from "@/lib/i18n";
import { useTagOptions } from "@/features/tags/hooks";
import { TagBadge } from "@/features/tags/components/tag-badge";
import { tagSlugsOf } from "../../summary-read";
import { LegendRow } from "./legend-row";

/**
 * The tag set, as a full replacement rather than a diff.
 *
 * Pre-ticked with what the run proposed, because that is exactly the list the
 * request sends. The additions and removals against the meeting's current tags
 * are counted above the button, so somebody can see what a click will change
 * before clicking it — a full-sync list has no other way to make "untick one
 * tag" comprehensible.
 */
export function TagDecision({
    tags,
    currentTags,
    proposedNames,
    onToggle,
    onAll,
    onNone,
    disabled,
}: {
    tags: string[];
    currentTags: string[];
    proposedNames: Map<string, string>;
    onToggle: (slug: string, on: boolean) => void;
    onAll: () => void;
    onNone: () => void;
    disabled: boolean;
}) {
    const { data: options = [] } = useTagOptions(undefined);

    // The registry's names win for a tag the hub already has — it is canonical
    // and the run's spelling is not — and the run's own name covers a tag it is
    // introducing, which the registry cannot name because it does not exist yet.
    const nameBySlug = new Map<string, string>([
        ...proposedNames,
        ...options.map((tag) => [tag.slug, tag.name] as const),
    ]);

    // The registry's color for the same slug — a chip the registry already
    // colored renders with it here too, one look everywhere (F10 follow-up).
    const colorBySlug = new Map(
        options.map((tag) => [tag.slug, tag.color] as const),
    );

    /**
     * Only the tags this decision is actually about: what the run proposed,
     * and what the meeting already carries. Not the whole tag registry — the
     * request sends the meeting's tag set *in full*, so an unticked box means
     * "this meeting is not tagged that", and offering every tag in the hub made
     * that a statement about several hundred tags nobody was deciding anything
     * about. It also buried the only two lists that matter: the additions and
     * the removals. Adding a tag the run never suggested is a different job and
     * has its own place — the tags tab, which edits the meeting's tagging
     * directly.
     *
     * A slug the registry does not have yet still appears under its own name,
     * because the run's own suggestions have to be decidable and the accept
     * endpoint creates them.
     */
    const slugs = [...new Set([...tagSlugsOf(tags), ...currentTags])];

    return (
        <FieldSet>
            <LegendRow legend={t("boardMeetings.decision.meetingTagsLegend")}>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onAll}
                    disabled={disabled}
                >
                    {t("boardMeetings.decision.selectAll")}
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onNone}
                    disabled={disabled}
                >
                    {t("boardMeetings.decision.selectNone")}
                </Button>
            </LegendRow>

            {slugs.length === 0 ? (
                <FieldDescription>
                    {t("boardMeetings.decision.noTagProposal")}
                </FieldDescription>
            ) : (
                <div className="flex flex-wrap items-center gap-2">
                    {slugs.map((slug) => (
                        <Field
                            key={slug}
                            orientation="horizontal"
                            className="w-auto"
                            data-disabled={disabled || undefined}
                        >
                            <Checkbox
                                checked={tags.includes(slug)}
                                onCheckedChange={(value) =>
                                    onToggle(slug, value === true)
                                }
                                disabled={disabled}
                            />
                            <FieldLabel className="font-normal">
                                <TagBadge
                                    name={nameBySlug.get(slug) ?? slug}
                                    color={colorBySlug.get(slug) ?? null}
                                />
                                {!currentTags.includes(slug) && (
                                    <Badge variant="success">{t("boardMeetings.decision.newBadge")}</Badge>
                                )}
                            </FieldLabel>
                        </Field>
                    ))}
                </div>
            )}
        </FieldSet>
    );
}
