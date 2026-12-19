import IconHash from "@tabler/icons-react/icons/IconHash";
import IconX from "@tabler/icons-react/icons/IconX";

import { Badge, type VariantProps, badgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/**
 * The one way a tag renders as a chip (F10 follow-up, table 7.5): the
 * tag's own color as a dot when one was chosen, the hash glyph when not,
 * then the name — identically in the meetings table, the card view, the
 * detail chips, the summary decision and the form's selected chips.
 * Wherever a chip is being edited rather than read, `onRemove` adds the
 * x that takes it back off — removing a chosen tag no longer means
 * reopening the picker to find it.
 *
 * Picker rows (combobox options, selects, merge lists) are menus, not
 * chips: they show the dot when a color exists and nothing otherwise.
 */
export function TagBadge({
    name,
    color,
    variant = "outline",
    onRemove,
    removeLabel,
    className,
}: {
    name: string;
    /** #RRGGBB when the tag chose one; null renders the hash glyph. */
    color?: string | null;
    variant?: VariantProps<typeof badgeVariants>["variant"];
    /** Present only where the chip is editable — renders the remove x. */
    onRemove?: () => void;
    /** Accessible name for the x, e.g. «حذف فوری». */
    removeLabel?: string;
    className?: string;
}) {
    return (
        <Badge variant={variant} className={cn("gap-1", className)}>
            {color ? (
                <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: color }}
                />
            ) : (
                <IconHash data-icon="inline-start" />
            )}
            {name}
            {onRemove ? (
                // A plain button on the chip's trailing edge, not a Button
                // component: the badge is a span and this stays one
                // interactive element, sized to the chip the way the
                // combobox's own chip-remove is.
                <button
                    type="button"
                    onClick={onRemove}
                    aria-label={removeLabel}
                    title={removeLabel}
                    className="-me-1 flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:size-2.5!"
                >
                    <IconX />
                </button>
            ) : null}
        </Badge>
    );
}
