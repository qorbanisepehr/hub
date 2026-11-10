import type { QueryClient } from "@tanstack/react-query";

import { notificationKeys } from "@/lib/query-keys";
import type { AppNotification } from "./types";

type NotificationPages = {
    pages: { data: AppNotification[] }[];
};

/**
 * Move the read state in the cache as soon as the request is accepted.
 *
 * The list is corrected, not merely invalidated: an invalidated query keeps
 * showing its old rows until the refetch returns, so the row somebody just
 * clicked would stay bold for the length of the round trip. The refetch still
 * runs afterwards — the local write is a guess about other tabs, the re-read is
 * the truth.
 *
 * The badge is corrected from the cached rows themselves whenever any list is
 * loaded, so it never lags behind the row it sits above. With nothing loaded
 * there is nothing to count; that case waits for the user's own count.
 */
export function readOneInCache(queryClient: QueryClient, id: string): void {
    const lists = cachedLists(queryClient);

    if (lists.length === 0) {
        return;
    }

    const readAt = new Date().toISOString();
    let changed = false;

    for (const [key, pages] of lists) {
        queryClient.setQueryData(
            key,
            mapPages(pages, (notification) => {
                if (notification.id !== id || notification.read_at !== null) {
                    return notification;
                }

                changed = true;

                return { ...notification, read_at: readAt };
            }),
        );
    }

    if (changed) {
        syncCount(queryClient);
    }
}

/**
 * Turn every cached notification read, for immediate feedback.
 *
 * Reading them all makes the count zero by definition, so the badge is set
 * rather than counted.
 */
export function readAllInCache(queryClient: QueryClient): void {
    const lists = cachedLists(queryClient);

    if (lists.length === 0) {
        return;
    }

    const readAt = new Date().toISOString();

    for (const [key, pages] of lists) {
        queryClient.setQueryData(
            key,
            mapPages(pages, (notification) =>
                notification.read_at === null
                    ? { ...notification, read_at: readAt }
                    : notification,
            ),
        );
    }

    queryClient.setQueryData(notificationKeys.unreadCount(), 0);
}

/** Recount the badge from the lists the cache already holds. */
function syncCount(queryClient: QueryClient): void {
    const total = cachedLists(queryClient).reduce(
        (sum, [, pages]) =>
            sum +
            pages.pages.reduce(
                (pageSum, page) =>
                    pageSum +
                    page.data.filter((n) => n.read_at === null).length,
                0,
            ),
        0,
    );

    queryClient.setQueryData(notificationKeys.unreadCount(), total);
}

function cachedLists(
    queryClient: QueryClient,
): [readonly unknown[], NotificationPages][] {
    return queryClient
        .getQueriesData<NotificationPages>({ queryKey: notificationKeys.lists() })
        .filter(
            (entry): entry is [readonly unknown[], NotificationPages] =>
                entry[1] !== undefined,
        );
}

function mapPages(
    pages: NotificationPages,
    map: (notification: AppNotification) => AppNotification,
): NotificationPages {
    return {
        ...pages,
        pages: pages.pages.map((page) => ({
            ...page,
            data: page.data.map(map),
        })),
    };
}
