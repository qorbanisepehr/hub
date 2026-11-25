import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/use-auth";
import type { AppNotification } from "@/features/notifications/types";
import { getEcho } from "@/lib/realtime/echo";
import { notificationKeys } from "@/lib/query-keys";

import { useRealtimeNotificationToast } from "./use-realtime-notification-toast";

/**
 * Realtime refresh for the notification centre (architecture §29/§30).
 *
 * Subscribes the signed-in user to their private channel
 * (users.{id}.notifications) and, on every `notification.created` broadcast,
 * invalidates the notification queries so the bell refetches from the API —
 * which remains the source of truth. The broadcast payload also drives the
 * user-facing toast: an OS-level desktop notification while the tab is
 * hidden, an in-app sonner toast otherwise (§25). When Reverb is not
 * configured, `getEcho()` returns null and the 60s poll keeps working (§56).
 *
 * The handler is held in a ref so a changing callback never tears the
 * subscription down: for an inline callback that is every render, and a
 * dropped channel loses whatever arrived while it was being rebuilt.
 *
 * Mounted by the shell rather than by the bell: a notification that arrives
 * while the sidebar is collapsed or the bell is off screen still has to reach
 * the person it was sent to, and one subscription for the session beats one
 * per reader of it.
 */
export function useNotificationChannel() {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const showRealtimeToast = useRealtimeNotificationToast();

    const onNotification = useRef(showRealtimeToast);
    onNotification.current = showRealtimeToast;

    const userId = user?.id ?? null;

    useEffect(() => {
        if (userId === null) {
            return;
        }

        const echo = getEcho();
        if (!echo) {
            return;
        }

        const channel = echo.private(`users.${userId}.notifications`);

        channel.listen(".notification.created", (payload: AppNotification) => {
            void queryClient.invalidateQueries({
                queryKey: notificationKeys.all,
            });
            onNotification.current(payload);
        });

        return () => {
            channel.stopListening(".notification.created");
            echo.leaveChannel(channel.name);
        };
    }, [userId, queryClient]);
}
