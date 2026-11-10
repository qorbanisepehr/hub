import type { QueryClient } from "@tanstack/react-query";

import { notificationKeys } from "@/lib/query-keys";
import type { PaginatedResponse } from "@/lib/types";
import { fetchNotifications, markNotificationRead } from "./api";
import { notificationHref } from "./notification-href";
import { readManyInCache } from "./read-sync";
import type { AppNotification } from "./types";

/**
 * Notifications that point at the page being opened are read by opening it.
 *
 * A notification is an announcement that something happened at a destination.
 * Once the reader is at that destination, the announcement has done its job —
 * and leaving it lit means the bell keeps claiming work that the page in front
 * of the reader has already answered (§53, §55).
 *
 * Only notifications carrying a deep link count. A failed-login alert has no
 * page, so no visit can stand in for reading it; dismissing it is a decision
 * the reader still has to make.
 */
export async function markVisitedNotificationsRead(
    queryClient: QueryClient,
    href: string,
    options: { navigation: string | null },
): Promise<void> {
    const ids = inCache(queryClient, href);

    // A route reached at start-up has no in-app navigation behind it: the tab
    // was pointed at the URL, not navigated to it, so "the reader followed the
    // notification here" is a guess. Reading on a later visit is enough.
    if (options.navigation !== null) {
        ids.push(...(await fromFirstPage(queryClient, href)));
    }

    if (ids.length === 0) {
        return;
    }

    readManyInCache(queryClient, ids);

    // Reading is idempotent server-side, so a failure is retried by the next
    // fetch of the same page rather than shown: the badge settling seconds
    // later is a smaller lie than an error for something already accomplished.
    const failed = (
        await Promise.allSettled(ids.map((id) => markNotificationRead(id)))
    ).some((result) => result.status === "rejected");

    // The cache was moved optimistically; a rejected write there is a fact the
    // server would contradict, so the next observer re-reads instead of the
    // correction outliving the page it belongs to. A success only marks stale,
    // for the same reason as the single-row mutation.
    void queryClient.invalidateQueries({
        queryKey: notificationKeys.all,
        refetchType: failed ? "active" : "none",
    });
}

function inCache(queryClient: QueryClient, href: string): string[] {
    const ids = new Set<string>();

    for (const [, page] of queryClient.getQueriesData<
        PaginatedResponse<AppNotification>
    >({ queryKey: notificationKeys.lists() })) {
        for (const notification of page?.data ?? []) {
            if (notification.read_at === null && pointsAt(notification, href)) {
                ids.add(notification.id);
            }
        }
    }

    return [...ids];
}

/**
 * The newest page is checked for the destination because a notification the
 * reader lands on directly was most likely never in the bell's short list —
 * and the newest page is where a fresh one lives.
 */
async function fromFirstPage(
    queryClient: QueryClient,
    href: string,
): Promise<string[]> {
    try {
        const { data } = await fetchNotifications();

        // Seeded only when nobody is showing that page: the centre's own query
        // is the one that owns it, and overwriting it here could drop rows it
        // had just marked read back into an unread state on screen.
        if (queryClient.getQueryData(notificationKeys.list({})) === undefined) {
            queryClient.setQueryData(notificationKeys.list({}), data);
        }

        return data.data
            .filter(
                (notification) =>
                    notification.read_at === null &&
                    pointsAt(notification, href),
            )
            .map((notification) => notification.id);
    } catch {
        // Nothing is read without evidence: the cached lists above still count.
        return [];
    }
}

/**
 * Whether a notification's destination is the page being opened.
 *
 * Compared at the pathname: opening the page a notification points at is
 * opening what it announced, and the banner stays in the bell until the reader
 * has had the page in front of them. Query params only pick a view of that
 * page, so a filtered page is the same page.
 */
function pointsAt(notification: AppNotification, href: string): boolean {
    const target = notificationHref(notification);

    return target !== null && pathnameOf(target) === pathnameOf(href);
}

function pathnameOf(url: string): string {
    const pathname = url.split(/[?#]/, 1)[0];

    return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}
