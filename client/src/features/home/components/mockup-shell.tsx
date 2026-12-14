import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type MockupShellProps = {
    /** Window title, e.g. "گزارش حضور و غیاب". */
    title: string;
    children: ReactNode;
    className?: string;
    /** Trailing element in the title bar (a live badge, a count, ...). */
    action?: ReactNode;
};

/**
 * Shared "product window" chrome for the illustrative UI mockups: a title
 * bar with traffic dots that makes a block of markup read as a screen of
 * the actual application.
 */
export function MockupShell({
    title,
    children,
    className,
    action,
}: MockupShellProps) {
    return (
        <div
            className={cn(
                "overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md",
                className,
            )}
        >
            <div className="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                    <span
                        className="size-3 shrink-0 rounded-full bg-destructive/60"
                        aria-hidden
                    />
                    <span
                        className="size-3 shrink-0 rounded-full bg-warning/60"
                        aria-hidden
                    />
                    <span
                        className="size-3 shrink-0 rounded-full bg-success/60"
                        aria-hidden
                    />
                    <span className="ms-2 truncate text-xs font-medium text-muted-foreground">
                        {title}
                    </span>
                </div>
                {action}
            </div>
            <div className="p-4 md:p-5">{children}</div>
        </div>
    );
}
