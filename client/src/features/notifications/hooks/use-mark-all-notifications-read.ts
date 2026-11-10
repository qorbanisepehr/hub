import { useMutation, useQueryClient } from "@tanstack/react-query";
import { markAllNotificationsRead } from "../api";
import { notificationKeys } from "@/lib/query-keys";
import { readAllInCache } from "../read-sync";

/**
 * Mark every unread notification as read (DB-level update server-side).
 *
 * Optimistic: "خواندن همه" is pressed precisely when the badge is in the way,
 * and leaving it lit until the round trip finishes reads like the press was
 * missed. Reading all of them makes the badge zero by definition, so it is set
 * rather than counted.
 */
export function useMarkAllNotificationsRead() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => markAllNotificationsRead(),
        onMutate: () => {
            readAllInCache(queryClient);
        },
        // Stale, not refetched: this write makes every unread row read, so the
        // cache is already right, and an immediate refetch would only race the
        // write — a response that predates it would light the badge back up as
        // if the press had been ignored. The next observer picks up the server.
        onSettled: () => {
            void queryClient.invalidateQueries({
                queryKey: notificationKeys.all,
                refetchType: "none",
            });
        },
    });
}
