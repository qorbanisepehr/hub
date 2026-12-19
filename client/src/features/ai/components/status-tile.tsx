import type { ReactNode } from "react";
import IconCheck from "@tabler/icons-react/icons/IconCheck";
import IconBrain from "@tabler/icons-react/icons/IconBrain";

import { Card, CardContent } from "@/components/ui/card";

/**
 * One headline fact. Deliberately quiet: it states the number, names what it
 * is, and adds one sentence about what it means.
 */
export function StatusTile({
    icon: Icon,
    label,
    value,
    hint,
    tone = "default",
    onClick,
}: {
    icon: typeof IconBrain;
    label: string;
    value: ReactNode;
    hint?: string;
    tone?: "default" | "success" | "warning";
    /** Makes the whole tile a button, for a tile that has somewhere to go. */
    onClick?: () => void;
}) {
    const body = (
        <CardContent className="flex items-start gap-3 px-4">
            <span
                className={
                    tone === "warning"
                        ? "bg-warning/10 text-warning grid size-9 shrink-0 place-items-center rounded-lg"
                        : tone === "success"
                          ? "bg-success/10 text-success grid size-9 shrink-0 place-items-center rounded-lg"
                          : "bg-muted text-muted-foreground grid size-9 shrink-0 place-items-center rounded-lg"
                }
            >
                {tone === "success" ? (
                    <IconCheck className="size-4" />
                ) : (
                    <Icon className="size-4" />
                )}
            </span>
            <div className="min-w-0">
                <p className="text-muted-foreground text-xs">{label}</p>
                <p className="truncate text-lg font-semibold">{value}</p>
                {hint && (
                    <p className="text-muted-foreground mt-0.5 line-clamp-2 text-xs">
                        {hint}
                    </p>
                )}
            </div>
        </CardContent>
    );

    if (onClick === undefined) {
        return <Card className="gap-2 py-4">{body}</Card>;
    }

    return (
        <Card className="hover:border-ring gap-2 py-4 transition-colors">
            <button
                type="button"
                onClick={onClick}
                className="rounded-xl text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
                {body}
            </button>
        </Card>
    );
}
