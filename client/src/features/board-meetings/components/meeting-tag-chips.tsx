import { useNavigate } from "@tanstack/react-router";

import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { TagBadge } from "@/features/tags/components/tag-badge";
import type { BoardMeetingTagDto } from "../types";

/**
 * The meeting's tags, each one a link into the filtered list.
 *
 * Clickable because "which other meetings are about this?" is the question a tag
 * raises, and the answer is one click away rather than a trip to the filter bar
 * to retype a slug. The target is the list's own URL state, so it is a real
 * link: middle-click and open-in-new-tab work, and the back button steps out of
 * the filter the way a person expects.
 *
 * Read-only by design. Editing a meeting's tagging happens in the edit dialog,
 * where the change is submitted deliberately; a chip that silently rewrote the
 * record on click would make a navigation into an edit, and there is no undo
 * on a tag list.
 *
 * The chip itself is the shared TagBadge (F10 follow-up): the same
 * dot-or-glyph rendering the table, the cards and the form's selected
 * chips use, instead of this page's own tab-styled badge.
 */
export function MeetingTagChips({
    tags,
    className,
}: {
    tags: BoardMeetingTagDto[];
    className?: string;
}) {
    const navigate = useNavigate();

    if (tags.length === 0) {
        return (
            <span className="text-muted-foreground text-sm">{t("boardMeetings.tags.none")}</span>
        );
    }

    return (
        <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
            {tags.map((tag) => (
                // A real <button> around the badge rather than the badge's
                // `render` prop: the badge is a span, and a button inside a
                // button is invalid HTML that a screen reader and a keyboard
                // both handle badly.
                <button
                    key={tag.slug}
                    type="button"
                    // Replace rather than push: arriving at a filtered list
                    // and then needing two presses of back — once out of the
                    // list, once out of the meeting — is the wrong number of
                    // steps for "show me more of these".
                    onClick={() => {
                        void navigate({
                            to: "/board-meetings",
                            search: { tags: [tag.slug] },
                        });
                    }}
                    title={t("boardMeetings.tags.showOthers", { name: tag.name })}
                    className="cursor-pointer"
                >
                    <TagBadge name={tag.name} color={tag.color} />
                </button>
            ))}
        </div>
    );
}
