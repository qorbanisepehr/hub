import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
    IconBell,
    IconBellOff,
    IconChecklist,
    IconChevronLeft,
    IconCircleFilled,
} from "@tabler/icons-react";

import { EmptyState } from "@/components/layout";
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
import {
    useMarkAllNotificationsRead,
    useMarkNotificationRead,
    useNotificationChannel,
    useNotifications,
    useRealtimeStatus,
    useUnreadCount,
} from "@/features/notifications/hooks";
import { notificationHref } from "@/features/notifications/notification-href";
import type { AppNotification } from "@/features/notifications/types";
import { toPersianRelative } from "@/lib/date-format";
import { cn } from "@/lib/utils";

/** Recent notifications shown in the dropdown panel. */
const RECENT_PAGE_SIZE = 6;

/** Row placeholders rendered while the recent list is loading. */
const SKELETON_ROWS = [0, 1, 2] as const;

/** The bell title, per connection state — the badge alone cannot say this. */
const STATUS_LABEL = {
    connected: "به‌روزرسانی زنده فعال است",
    connecting: "در حال اتصال به به‌روزرسانی زنده…",
    offline: "به‌روزرسانی زنده در دسترس نیست؛ هر دقیقه بازخوانی می‌شود",
} as const;

/**
 * Header bell: backend-authoritative unread badge + a dropdown of the most
 * recent notifications. Opening the panel reconciles list and count with the
 * API (architecture §54, §56); marking items read is idempotent by
 * notification id (§55). Realtime (Reverb) invalidates the queries on
 * `notification.created` when configured; otherwise the 60s poll covers it
 * (§29/§30).
 *
 * The panel shows what just happened, so it dates its rows relatively
 * («۳ دقیقه پیش») and keeps them current while it is open, rather than
 * printing a calendar date that a person has to work backwards from.
 */
export function NotificationsBell() {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);

    useNotificationChannel();
    const status = useRealtimeStatus();

    const unreadCount = useUnreadCount();
    const count = unreadCount.data ?? 0;

    const recent = useNotifications({ page: 1, per_page: RECENT_PAGE_SIZE });
    const markRead = useMarkNotificationRead();
    const markAll = useMarkAllNotificationsRead();
    const { refetch: refetchRecent } = recent;
    const { refetch: refetchUnreadCount } = unreadCount;

    // On open, not on every render: `recent` and `unreadCount` are new objects
    // each time the hooks run, so depending on them re-fetched in a loop for as
    // long as the panel stayed open.
    useEffect(() => {
        if (!open) {
            return;
        }

        void refetchRecent();
        void refetchUnreadCount();
    }, [open, refetchRecent, refetchUnreadCount]);

    const notifications = recent.data?.data ?? [];

    /**
     * Open a notification like the notification center does: navigate to its
     * real destination when one exists, otherwise fall back to the center,
     * and mark it read when still unread (architecture §53, §55).
     */
    const openNotification = (notification: AppNotification) => {
        const href = notificationHref(notification) ?? "/notifications";

        setOpen(false);
        void navigate({ to: href });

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
                                ? `اعلان‌ها (${count.toLocaleString("fa-IR")} خوانده‌نشده)`
                                : "اعلان‌ها"
                        }
                    />
                }
            >
                <IconBell className="size-5" />
                {count > 0 ? (
                    <span className="bg-destructive pointer-events-none absolute -top-1 -end-1 grid min-w-4 place-items-center rounded-full px-1 text-[10px] leading-4 text-white tabular-nums">
                        {count > 99 ? "۹۹+" : count.toLocaleString("fa-IR")}
                    </span>
                ) : (
                    status === "connected" && (
                        <span
                            className="bg-success pointer-events-none absolute top-1.5 end-1.5 size-1.5 rounded-full"
                            aria-hidden="true"
                        />
                    )
                )}
            </DropdownMenuTrigger>

            <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-80 p-0 sm:w-96"
            >
                <DropdownMenuGroup>
                    <DropdownMenuLabel className="flex items-center justify-between px-3 py-2.5">
                        <span className="flex items-center gap-1.5">
                            <span className="text-sm font-medium text-foreground">
                                اعلان‌ها
                            </span>
                            {count > 0 && (
                                <span className="bg-primary/10 text-primary rounded-full px-1.5 text-[11px] font-medium tabular-nums">
                                    {count.toLocaleString("fa-IR")} جدید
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
                                خواندن همه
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
                            message="اعلانی ندارید"
                            variant="compact"
                            className="py-6"
                        />
                    )}
                </div>

                <DropdownMenuSeparator className="mx-0" />
                <div className="flex items-center justify-between gap-2 px-1 py-1">
                    <span
                        className="text-muted-foreground inline-flex items-center gap-1.5 px-2 text-[11px]"
                        title={STATUS_LABEL[status]}
                    >
                        <IconCircleFilled
                            className={cn(
                                "size-2",
                                status === "connected" && "text-success",
                                status === "connecting" && "text-warning",
                                status === "offline" && "text-muted-foreground/50",
                            )}
                            aria-hidden="true"
                        />
                        {status === "connected"
                            ? "زنده"
                            : status === "connecting"
                              ? "در حال اتصال"
                              : "بازخوانی دوره‌ای"}
                    </span>
                    <DropdownMenuItem
                        className="text-primary justify-center gap-1 font-medium"
                        onClick={() => {
                            setOpen(false);
                            void navigate({ to: "/notifications" });
                        }}
                    >
                        مشاهده همه
                        <IconChevronLeft className="size-3.5" />
                    </DropdownMenuItem>
                </div>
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
        <div className="border-border/60 relative border-b last:border-b-0">
            {unread && (
                <span
                    className="bg-primary absolute start-0 top-1/2 size-1 -translate-y-1/2 rounded-full"
                    aria-hidden="true"
                />
            )}
            <button
                type="button"
                onClick={onOpen}
                className={cn(
                    "hover:bg-accent focus-visible:bg-accent flex w-full cursor-pointer items-start gap-2.5 px-3 py-2.5 text-start outline-hidden transition-colors",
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
                            title={new Date(
                                notification.created_at,
                            ).toLocaleString("fa-IR")}
                        >
                            {toPersianRelative(notification.created_at)}
                        </time>
                        {unread &&
                            notificationHref(notification) !== null && (
                                <span className="text-primary/80">
                                    · ادامه
                                </span>
                            )}
                    </span>
                </span>
            </button>
        </div>
    );
}
