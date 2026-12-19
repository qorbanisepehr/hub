import IconDownload from "@tabler/icons-react/icons/IconDownload";
import IconEye from "@tabler/icons-react/icons/IconEye";
import IconFileText from "@tabler/icons-react/icons/IconFileText";
import IconReplace from "@tabler/icons-react/icons/IconReplace";
import IconStar from "@tabler/icons-react/icons/IconStar";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { toPersianRelative } from "@/lib/date-format";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import type { TemplateDto } from "@/features/board-meetings/templates-api";
import { FORMATS } from "./formats";

/**
 * One template in the library list.
 *
 * Row actions are always visible rather than hover-revealed: icon-only
 * actions that appear on hover are undiscoverable until stumbled on, and
 * invisible on touch. The tooltip carries the name hover used to.
 */
export function TemplateRow({
    template,
    canManage,
    canPreview,
    isPending,
    isPreviewing,
    isDownloading,
    onPreview,
    onDownload,
    onReplace,
    onMakeDefault,
    onDelete,
}: {
    template: TemplateDto;
    canManage: boolean;
    canPreview: boolean;
    isPending: boolean;
    isPreviewing: boolean;
    isDownloading: boolean;
    onPreview: () => void;
    onDownload: () => void;
    onReplace: () => void;
    onMakeDefault: () => void;
    onDelete: () => void;
}) {
    const meta = FORMATS.find((option) => option.key === template.format);
    const Icon = meta?.icon ?? IconFileText;

    return (
        <li
            className={cn(
                "group flex flex-wrap items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40",
                template.is_default &&
                    "border-s-4 border-s-primary/40 bg-primary/5",
            )}
        >
            <div
                className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-xl border",
                    meta?.tone ?? "bg-muted text-muted-foreground",
                )}
            >
                <Icon className="size-5" />
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-medium">
                        {template.name}
                    </span>

                    {template.is_default && (
                        <Badge variant="info">
                            <IconStar className="size-3" />
                            {t("boardMeetings.templates.defaultBadge")}
                        </Badge>
                    )}
                </div>

                <p className="text-xs text-muted-foreground">
                    {meta?.label ?? template.format} ·{" "}
                    {new Intl.NumberFormat("fa-IR", {
                        maximumFractionDigits: 0,
                    }).format(template.size / 1024)}{" "}
                    {t("boardMeetings.templates.sizeUnit")}
                    {template.updated_at && (
                        <>
                            {" · "}
                            {t("boardMeetings.templates.lastChanged")}{" "}
                            {template.updated_by_name ??
                                t("boardMeetings.templates.deletedUser")}
                            ،{" "}
                            {toPersianRelative(template.updated_at)}
                        </>
                    )}
                </p>
            </div>

            {canManage && (
                <TooltipProvider>
                    <div className="flex items-center gap-1 rounded-lg border border-border/60 bg-card/70 p-1 shadow-xs">
                        {canPreview && (
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label={t("boardMeetings.templates.preview")}
                                            onClick={onPreview}
                                            disabled={isPending || isPreviewing}
                                        >
                                            {isPreviewing ? (
                                                <Spinner className="size-4" />
                                            ) : (
                                                <IconEye className="size-4" />
                                            )}
                                        </Button>
                                    }
                                />
                                <TooltipContent>
                                    {t("boardMeetings.templates.preview")}
                                </TooltipContent>
                            </Tooltip>
                        )}

                        {!template.is_default && (
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label={t("boardMeetings.templates.makeDefault")}
                                            onClick={onMakeDefault}
                                            disabled={isPending}
                                        >
                                            <IconStar className="size-4" />
                                        </Button>
                                    }
                                />
                                <TooltipContent>
                                    {t("boardMeetings.templates.makeDefault")}
                                </TooltipContent>
                            </Tooltip>
                        )}

                        <Tooltip>
                            <TooltipTrigger
                                render={
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        aria-label={t("boardMeetings.templates.download")}
                                        onClick={onDownload}
                                        disabled={isPending}
                                    >
                                        {isDownloading ? (
                                            <Spinner className="size-4" />
                                        ) : (
                                            <IconDownload className="size-4" />
                                        )}
                                    </Button>
                                }
                            />
                            <TooltipContent>
                                {t("boardMeetings.templates.download")}
                            </TooltipContent>
                        </Tooltip>

                        <Tooltip>
                            <TooltipTrigger
                                render={
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        aria-label={t("boardMeetings.templates.replace")}
                                        onClick={onReplace}
                                        disabled={isPending}
                                    >
                                        <IconReplace className="size-4" />
                                    </Button>
                                }
                            />
                            <TooltipContent>
                                {t("boardMeetings.templates.replace")}
                            </TooltipContent>
                        </Tooltip>

                        <ConfirmDeleteButton
                            iconOnly
                            onConfirm={onDelete}
                            isPending={isPending}
                        />
                    </div>
                </TooltipProvider>
            )}
        </li>
    );
}
