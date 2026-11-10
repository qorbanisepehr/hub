import { useQuery } from "@tanstack/react-query";
import { fetchUnreadCount } from "../api";
import { notificationKeys } from "@/lib/query-keys";

/**
 * Backend-authoritative unread count for the header bell.
 *
 * The poll is the fallback, not the mechanism: the private channel invalidates
 * this key on every `notification.created`, so a live connection needs no
 * timer. Where Reverb is absent the poll is what keeps the badge honest, and a
 * minute of staleness is the price of not having a socket.
 */
export function useUnreadCount() {
    return useQuery({
        queryKey: notificationKeys.unreadCount(),
        queryFn: async () => {
            const { data } = await fetchUnreadCount();
            return data.data.count;
        },
        refetchInterval: 60_000,
    });
}
