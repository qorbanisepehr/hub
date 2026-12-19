import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * One toolbar button. Toolbar buttons keep the caret in the editor: pressing a
 * button must not take focus from the content, or the command applies to a
 * selection the editor no longer has.
 */
export function Tool({
    label,
    icon,
    active,
    expanded,
    onClick,
}: {
    label: string;
    icon: ReactNode;
    /** Formatting the caret currently has — a pressed toggle. */
    active?: boolean;
    /** Panel this button opens or closes, when it is a toggle. */
    expanded?: boolean;
    onClick: () => void;
}) {
    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={label}
            title={label}
            aria-pressed={active}
            aria-expanded={expanded}
            onClick={onClick}
            onMouseDown={(event) => event.preventDefault()}
            className={cn(
                "text-muted-foreground hover:text-foreground size-7 [&_svg]:size-4",
                (active === true || expanded === true) &&
                    "bg-accent text-foreground",
            )}
        >
            {icon}
        </Button>
    );
}

export function ToolbarSeparator() {
    return <span aria-hidden className="bg-border mx-0.5 h-5 w-px" />;
}
