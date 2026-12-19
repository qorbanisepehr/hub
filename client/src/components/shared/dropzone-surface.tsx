import type { ComponentType } from "react";
import IconUpload from "@tabler/icons-react/icons/IconUpload";

import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

type DropzoneSurfaceProps = {
    icon?: ComponentType<{ className?: string }>;
    title?: string;
    description?: string;
    className?: string;
};

/**
 * The visual half of a drop target (review F9): the dashed card rendered
 * inside a {@see BaseDropzone}. Presentation only — drag depth, the file
 * picker and the accept contract all live in BaseDropzone, so every place
 * that accepts files looks and behaves the same, whatever the feature
 * around it. The meeting upload dialogs and both import sections render
 * this instead of their own raw `<input type="file">` rows.
 */
export function DropzoneSurface({
    icon: Icon = IconUpload,
    title,
    description,
    className,
}: DropzoneSurfaceProps) {
    return (
        <div
            className={cn(
                "flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed bg-background px-4 py-6 text-center transition-colors",
                "border-foreground/20 hover:border-foreground/35 hover:bg-muted/35 dark:border-foreground/25",
                "motion-reduce:transition-none",
                className,
            )}
        >
            <Icon className="size-5 text-muted-foreground" />
            <div className="text-sm font-medium">
                {title ?? t("uploads.dropTitle")}
            </div>
            {description ? (
                <div className="text-xs text-muted-foreground">{description}</div>
            ) : null}
        </div>
    );
}
