import IconUpload from "@tabler/icons-react/icons/IconUpload";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import type { TemplateFormatMeta } from "./formats";

/**
 * The library list's three states share one contract with the section: a
 * skeleton while loading, an invitation when empty, and rows otherwise.
 * Skeleton and empty state live together because they are the two shapes
 * the list takes before any row exists.
 */
export function TemplateListSkeleton() {
    return (
        <ul className="divide-y">
            {[0, 1, 2].map((row) => (
                <li key={row} className="flex items-center gap-3 px-4 py-3">
                    <Skeleton className="size-10 rounded-xl" />
                    <div className="grid flex-1 gap-2">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3 w-24" />
                    </div>
                </li>
            ))}
        </ul>
    );
}

export function EmptyTemplateState({
    format,
    canManage,
    onUpload,
}: {
    format: TemplateFormatMeta;
    canManage: boolean;
    onUpload: () => void;
}) {
    const Icon = format.icon;

    return (
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <div
                className={cn(
                    "grid size-12 place-items-center rounded-2xl border",
                    format.tone,
                )}
            >
                <Icon className="size-6" />
            </div>

            <div className="grid gap-1">
                <p className="font-medium">
                    {t("boardMeetings.templates.emptyTitle", {
                        format: format.label,
                    })}
                </p>
                <p className="max-w-sm text-sm text-muted-foreground">
                    {t("boardMeetings.templates.emptyDescription", {
                        accept: format.accept,
                    })}
                </p>
            </div>

            {canManage && (
                <Button onClick={onUpload}>
                    <IconUpload className="size-4" />
                    {t("boardMeetings.templates.emptyUpload")}
                </Button>
            )}
        </div>
    );
}
