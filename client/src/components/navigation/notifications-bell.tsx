import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import IconBell from "@tabler/icons-react/icons/IconBell";
import IconBellOff from "@tabler/icons-react/icons/IconBellOff";
import IconChecklist from "@tabler/icons-react/icons/IconChecklist";
import IconChevronLeft from "@tabler/icons-react/icons/IconChevronLeft";

import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useMarkAllNotificationsRead } from "@/features/notifications/hooks/use-mark-all-notifications-read";
import { useMarkNotificationRead } from "@/features/notifications/hooks/use-mark-notification-read";
import { useNotifications } from "@/features/notifications/hooks/use-notifications";
import { useUnreadCount } from "@/features/notifications/hooks/use-unread-count";
import { notificationHref } from "@/features/notifications/notification-href";
import type { AppNotification } from "@/features/notifications/types";
import { toPersianRelative } from "@/lib/date-format";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

/** Recent notifications shown in the dropdown panel. */
const RECENT_PAGE_SIZE = 6;

/** Row placeholders rendered while the recent list is loading. */
const SKELETON_ROWS = [0, 1, 2] as const;

/**
 * Header bell: backend-authoritative unread badge + a dropdown of the most
 * recent notifications (architecture §54, §56). Realtime (Reverb) invalidates
 * the queries on `notification.created` from the shell, which also reconciles
 * them whenever the page changes; opening the panel only picks up whatever
 * arrived since the last render. Marking items read is idempotent by
 * notification id (§55) and optimistic, so a row stops being bold under the
 * pointer instead of one round trip later.
 *
 * The panel shows what just happened, so it dates its rows relatively
 * («۳ دقیقه پیش») and keeps them current while it is open, rather than
 * printing a calendar date that a person has to work backwards from.
 */
export function NotificationsBell() {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);

    const unreadCount = useUnreadCount();
    const count = unreadCount.data ?? 0;

    const recent = useNotifications({ page: 1, per_page: RECENT_PAGE_SIZE });
    const markRead = useMarkNotificationRead();
    const markAll = useMarkAllNotificationsRead();

    const notifications = recent.data?.data ?? [];

    /**
     * Open a notification like the notification center does: navigate to its
     * real destination when one exists, otherwise fall back to the center,
     * and mark it read when still unread (architecture §53, §55).
     */
    const openNotification = (notification: AppNotification) => {
        const href = notificationHref(notification);

        setOpen(false);

        if (href !== null) {
            // Entering the destination reads it, through the shell's sweep.
            void navigate({ to: href });

            return;
        }

        // Without a page of its own the centre is the only place it can be
        // read, so it is read here — the row must not stay bold behind the
        // panel that just sent the reader looking for it.
        if (notification.read_at === null) {
            markRead.mutate(notification.id);
        }
    };

    return (
        <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger
                render={
                    <Button
                        variant="ghost"
                        size="icon"
                        className="relative"
                        aria-label={
                            count > 0
                                ? t("notifications.bell.titleWithUnread", {
                                      count: count.toLocaleString("fa-IR"),
                                  })
                                : t("notifications.title")
                        }
                    />
                }
            >
                <IconBell className="size-5" />
                {count > 0 ? (
                    <span className="bg-destructive pointer-events-none absolute -top-1 -end-1 grid min-w-4 place-items-center rounded-full px-1 text-[10px] leading-4 text-white tabular-nums">
                        {count > 99
                            ? t("notifications.bell.badgeMax")
                            : count.toLocaleString("fa-IR")}
                    </span>
                ) : null}
            </DropdownMenuTrigger>

            <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-80 p-0 sm:w-96"
            >
                <DropdownMenuGroup>
                    <DropdownMenuLabel className="flex items-center justify-between px-3 py-2.5">
                        <span className="flex items-center gap-1.5">
                            <span className="text-foreground text-sm font-medium">
                                {t("notifications.title")}
                            </span>
                            {count > 0 && (
                                <span className="bg-primary/10 text-primary rounded-full px-1.5 text-[11px] font-medium tabular-nums">
                                    {t("notifications.bell.newCount", {
                                        count: count.toLocaleString("fa-IR"),
                                    })}
                                </span>
                            )}
                        </span>
                        {count > 0 && (
                            <button
                                type="button"
                                onClick={() => markAll.mutate()}
                                disabled={markAll.isPending}
                                className="text-primary hover:bg-accent inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors disabled:opacity-50"
                            >
                                <IconChecklist className="size-3.5" />
                                {markAll.isPending
                                    ? t("notifications.bell.marking")
                                    : t("notifications.readAll")}
                            </button>
                        )}
                    </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator className="mx-0" />

                <div className="max-h-96 overflow-y-auto">
                    {recent.isLoading ? (
                        <div className="space-y-2 p-3">
                            {SKELETON_ROWS.map((row) => (
                                <Skeleton key={row} className="h-12 w-full" />
                            ))}
                        </div>
                    ) : notifications.length > 0 ? (
                        notifications.map((notification) => (
                            <NotificationRow
                                key={notification.id}
                                notification={notification}
                                onOpen={() => openNotification(notification)}
                            />
                        ))
                    ) : (
                        <EmptyState
                            icon={IconBellOff}
                            message={t("notifications.bell.empty")}
                            variant="compact"
                            className="py-6"
                        />
                    )}
                </div>

                <DropdownMenuSeparator className="mx-0" />
                <DropdownMenuItem
                    className="text-primary justify-center gap-1 py-2 font-medium"
                    onClick={() => {
                        setOpen(false);
                        void navigate({ to: "/notifications" });
                    }}
                >
                    {t("notifications.bell.viewAll")}
                    <IconChevronLeft className="size-3.5" />
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function NotificationRow({
    notification,
    onOpen,
}: {
    notification: AppNotification;
    onOpen: () => void;
}) {
    const unread = notification.read_at === null;

    return (
        <button
            type="button"
            onClick={onOpen}
            className={cn(
                "hover:bg-accent focus-visible:bg-accent border-border/60 flex w-full cursor-pointer items-start gap-2.5 border-b px-3 py-2.5 text-start outline-hidden transition-colors last:border-b-0",
                unread && "bg-primary/[0.03]",
            )}
        >
            <span
                className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    unread ? "bg-primary" : "bg-transparent",
                )}
                aria-hidden="true"
            />
            <span className="min-w-0 flex-1">
                <span
                    className={cn(
                        "block text-sm leading-snug",
                        unread && "font-semibold",
                    )}
                >
                    {notification.title}
                </span>
                {notification.body ? (
                    <span className="text-muted-foreground mt-0.5 line-clamp-2 block text-xs">
                        {notification.body}
                    </span>
                ) : null}
                <span className="text-muted-foreground mt-1 flex items-center gap-1.5 text-[11px]">
                    <time
                        dateTime={notification.created_at}
                        title={new Date(notification.created_at).toLocaleString(
                            "fa-IR",
                        )}
                    >
                        {toPersianRelative(notification.created_at)}
                    </time>
                    {notificationHref(notification) !== null && (
                        <span className="text-primary/80">
                            · {t("notifications.bell.continue")}
                        </span>
                    )}
                </span>
            </span>
        </button>
    );
}
