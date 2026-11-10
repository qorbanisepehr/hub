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
        onSettled: () => {
            void queryClient.invalidateQueries({
                queryKey: notificationKeys.all,
            });
        },
    });
}
