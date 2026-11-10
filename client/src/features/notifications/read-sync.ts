import type { QueryClient } from "@tanstack/react-query";

import { notificationKeys } from "@/lib/query-keys";
import type { PaginatedResponse } from "@/lib/types";
import type { AppNotification, NotificationListParams } from "./types";

type NotificationPage = PaginatedResponse<AppNotification>;

type CachedList = {
    key: readonly unknown[];
    params: NotificationListParams;
    page: NotificationPage;
};

/**
 * A list that can still be corrected in place: one that is not filtered by
 * read state, so turning a row read never has to move it off the page.
 */
type UnfilteredList = CachedList & {
    page: NotificationPage & { meta: NonNullable<NotificationPage["meta"]> };
};

/**
 * Move read state in the cache as soon as the request is accepted.
 *
 * The list is corrected, not merely invalidated: an invalidated query keeps
 * showing its old rows until the refetch returns, so the row somebody just
 * clicked would stay bold for the length of the round trip. The refetch still
 * runs afterwards — the local write is a guess about other tabs, the re-read is
 * the truth.
 *
 * Filters are respected because they are part of the query key. The centre's
 * "only unread" view is filtered server-side, so a row read here must leave
 * it, while the "only read" view must gain it; correcting rows in place would
 * leave both views disagreeing with the next fetch.
 */
export function readOneInCache(queryClient: QueryClient, id: string): void {
    correctLists(queryClient, (notification) =>
        notification.id === id && notification.read_at === null
            ? { read_at: new Date().toISOString() }
            : null,
    );
}

/** Turn every cached notification read; reading them all makes the badge zero. */
export function readAllInCache(queryClient: QueryClient): void {
    correctLists(queryClient, (notification) =>
        notification.read_at === null
            ? { read_at: new Date().toISOString() }
            : null,
    );

    if (unfilteredLists(queryClient).length > 0) {
        queryClient.setQueryData(notificationKeys.unreadCount(), 0);
    }
}

/**
 * Turn a whole batch read, for the notifications a page just visited.
 *
 * Takes the ids rather than a predicate so the caller decides what "these
 * belong to this page" means, and keeps this module free of any opinion about
 * resources.
 */
export function readManyInCache(
    queryClient: QueryClient,
    ids: readonly string[],
): void {
    if (ids.length === 0) {
        return;
    }

    const wanted = new Set(ids);

    correctLists(queryClient, (notification) =>
        wanted.has(notification.id) && notification.read_at === null
            ? { read_at: new Date().toISOString() }
            : null,
    );
}

/**
 * Apply a `{ read_at }` change to every cached list that should show it.
 *
 * `change` returns null for rows that stay as they are. A row whose new state
 * does not match the list's `unread` filter — or a filter that no longer holds
 * its page count after the row leaves — is replaced by re-reading that query,
 * which is the only honest way to keep a server-filtered page full. The total
 * is corrected alongside the rows so the pager does not keep offering a page
 * that is now empty.
 */
function correctLists(
    queryClient: QueryClient,
    change: (notification: AppNotification) => { read_at: string } | null,
): void {
    for (const list of cachedLists(queryClient)) {
        let readRows = 0;

        const rows = list.page.data.map((notification) => {
            const next = change(notification);

            if (next === null) {
                return notification;
            }

            readRows += 1;

            return { ...notification, ...next };
        });

        if (readRows === 0) {
            continue;
        }

        if (fitsFilter(rows, list.params)) {
            queryClient.setQueryData(
                list.key,
                list.page.meta
                    ? {
                          ...list.page,
                          data: rows,
                          meta: {
                              ...list.page.meta,
                              total: Math.max(
                                  0,
                                  list.page.meta.total - readRows,
                              ),
                          },
                      }
                    : { ...list.page, data: rows },
            );

            continue;
        }

        // The page no longer matches its filter: re-read instead of guessing
        // which notification the server would promote into the empty slot.
        void queryClient.invalidateQueries({
            queryKey: list.key,
            exact: true,
        });
    }

    syncCount(queryClient);
}

function fitsFilter(
    rows: AppNotification[],
    params: NotificationListParams,
): boolean {
    if (params.unread === true) {
        return rows.every((row) => row.read_at === null);
    }

    if (params.unread === false) {
        return rows.every((row) => row.read_at !== null);
    }

    return true;
}

/** Recount the badge from every cached list that is not filtered by read state. */
function syncCount(queryClient: QueryClient): void {
    const unfiltered = unfilteredLists(queryClient);

    if (unfiltered.length === 0) {
        return;
    }

    const total = unfiltered.reduce(
        (sum, list) =>
            sum + list.page.data.filter((row) => row.read_at === null).length,
        0,
    );

    queryClient.setQueryData(notificationKeys.unreadCount(), total);
}

/**
 * Lists whose rows are all allowed to stay on the page once read.
 *
 * Counting the badge from a filtered list would count wrong: page 1 of "only
 * unread" is not every unread notification that exists, so a sum over what the
 * cache happens to hold would quietly replace the server's count with a smaller
 * made-up one.
 */
function unfilteredLists(queryClient: QueryClient): UnfilteredList[] {
    return cachedLists(queryClient).filter(
        (list): list is UnfilteredList =>
            list.params.unread === undefined && list.page.meta !== undefined,
    );
}

/**
 * Every cached notification list, with the params it was fetched under.
 *
 * The params live in the query key by construction (`notificationKeys.list`),
 * so reading them back is free; `unread` is the one the cache needs because it
 * decides which rows a page is allowed to show.
 */
function cachedLists(queryClient: QueryClient): CachedList[] {
    return queryClient
        .getQueriesData<NotificationPage>({
            queryKey: notificationKeys.lists(),
        })
        .flatMap(([key, page]) => {
            if (!page) {
                return [];
            }

            return [{ key, params: paramsOf(key), page }];
        });
}

const listKey = notificationKeys.lists();

function paramsOf(key: readonly unknown[]): NotificationListParams {
    const stored = key[listKey.length];

    return typeof stored === "object" && stored !== null
        ? (stored as NotificationListParams)
        : {};
}
