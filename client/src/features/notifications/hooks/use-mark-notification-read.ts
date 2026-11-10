import { useMutation, useQueryClient } from "@tanstack/react-query";
import { markNotificationRead } from "../api";
import { notificationKeys } from "@/lib/query-keys";
import { readOneInCache } from "../read-sync";

/**
 * Mark one notification as read.
 *
 * Optimistic, because the bell is where a person acts on an unread row and
 * making the result wait for two round trips turns a click into a wait. The
 * list row and the badge both move on acceptance; the follow-up refetch settles
 * other tabs and rows this one never loaded.
 */
export function useMarkNotificationRead() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => markNotificationRead(id),
        onMutate: (id) => {
            readOneInCache(queryClient, id);
        },
        // See useMarkAllNotificationsRead: an immediate refetch can race the
        // write and return the row still unread, undoing the edit the reader
        // just watched happen.
        onSettled: () => {
            void queryClient.invalidateQueries({
                queryKey: notificationKeys.all,
                refetchType: "none",
            });
        },
    });
}
