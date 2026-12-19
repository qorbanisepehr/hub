import type { ReactNode } from "react";

import IconBell from "@tabler/icons-react/icons/IconBell";
import IconCheck from "@tabler/icons-react/icons/IconCheck";
import IconSend from "@tabler/icons-react/icons/IconSend";
import IconX from "@tabler/icons-react/icons/IconX";

import { Button } from "@/components/ui/button";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Timeline, type TimelineItem } from "@/components/shared/timeline";
import type { Cv, CvLifecycleEvent } from "@/features/cv/types";
import { t } from "@/lib/i18n";
import { toPersianDate } from "@/lib/date-format";
import { getUserDisplayName } from "@/lib/user-display";

const EVENT_META: Record<
    CvLifecycleEvent["event"],
    { label: string; icon: ReactNode; iconClassName: string }
> = {
    submitted: {
        label: t("cv.actions.submit"),
        icon: <IconSend className="size-4" />,
        iconClassName: "text-primary",
    },
    approved: {
        label: t("cv.actions.approve"),
        icon: <IconCheck className="size-4" />,
        iconClassName: "text-success",
    },
    rejected: {
        label: t("cv.actions.reject"),
        icon: <IconX className="size-4" />,
        iconClassName: "text-destructive",
    },
};

function cvLifecycleItems(
    lifecycle: CvLifecycleEvent[] | null,
): TimelineItem[] {
    if (!lifecycle) return [];

    return lifecycle.map((event) => {
        const meta = EVENT_META[event.event];

        const description: string[] = [];
        if (event.event === "submitted") {
            description.push(t("cv.lifecycle.version", { n: event.version }));
        }
        if (event.by_user) {
            const role = event.by_user.role ? ` (${event.by_user.role})` : "";
            description.push(
                `${t("cv.lifecycle.byUser", {
                    name: getUserDisplayName(event.by_user),
                })}${role}`,
            );
        }
        if (event.reason) {
            description.push(t("cv.lifecycle.reason", { reason: event.reason }));
        }

        return {
            title: meta.label,
            time: toPersianDate(event.at),
            description: description.length
                ? description.join(" · ")
                : undefined,
            icon: meta.icon,
            iconClassName: meta.iconClassName,
        };
    });
}

export function CvTimelineModal({
    cv,
    open,
    onOpenChange,
}: {
    cv: Cv;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const items = cvLifecycleItems(cv.lifecycle);

    return (
        <ResponsiveDialog
            open={open}
            onOpenChange={onOpenChange}
            title={t("cv.lifecycle.title")}
            description={
                items.length ? undefined : t("cv.lifecycle.empty")
            }
        >
            {items.length ? (
                <Timeline items={items} />
            ) : (
                <p className="text-sm text-muted-foreground">
                    {t("cv.lifecycle.empty")}
                </p>
            )}
        </ResponsiveDialog>
    );
}

export function CvFeedbackMenu({ cv }: { cv: Cv }) {
    const rejections = (cv.lifecycle ?? []).filter(
        (event) => event.event === "rejected",
    );

    return (
        <Popover>
            <PopoverTrigger
                render={
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label={t("cv.lifecycle.feedback")}
                    >
                        <span className="relative inline-flex">
                            <IconBell className="size-4" />
                            {rejections.length > 0 && (
                                <span className="absolute -top-0.5 -end-0.5 size-2 rounded-full bg-destructive" />
                            )}
                        </span>
                    </Button>
                }
            />
            <PopoverContent align="end" className="w-80">
                <div className="flex items-center gap-2 px-1 pt-1">
                    <IconBell className="size-4 text-muted-foreground" />
                    <p className="text-sm font-medium">
                        {t("cv.lifecycle.feedback")}
                    </p>
                </div>

                {rejections.length ? (
                    <div className="space-y-2.5">
                        {rejections.toReversed().map((rejection, index) => (
                            <div
                                // oxlint-disable-next-line react/no-array-index-key -- lifecycle events carry no id; list is append-only
                                key={index}
                                className="rounded-md bg-muted/50 p-3"
                            >
                                <p className="text-sm font-medium text-destructive">
                                    {t("cv.actions.reject")}
                                </p>
                                {rejection.reason && (
                                    <p className="mt-1 text-sm">
                                        {rejection.reason}
                                    </p>
                                )}
                                <p className="mt-2 text-xs text-muted-foreground">
                                    {toPersianDate(rejection.at)}
                                    {rejection.by_user
                                        ? ` · ${getUserDisplayName(rejection.by_user)}`
                                        : ""}
                                </p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        {t("cv.lifecycle.feedbackEmpty")}
                    </p>
                )}
            </PopoverContent>
        </Popover>
    );
}
