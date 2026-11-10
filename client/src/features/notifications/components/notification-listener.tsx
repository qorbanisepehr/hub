import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";

import { useNotificationChannel } from "../hooks/use-notification-channel";
import { markVisitedNotificationsRead } from "../visited-resources";

/**
 * The router stamps every location it creates with a key naming the navigation
 * that produced it — internal bookkeeping, hence the underscore.
 */
declare global {
    interface HistoryState {
        // oxlint-disable no-underscore-dangle
        __TSR_key?: string;
    }
}

/**
 * Session-wide notification wiring, mounted once by the protected shell.
 *
 * Two jobs that outlive any one screen: keep the private channel open for as
 * long as the user is signed in, and retire the notifications that point at a
 * page the moment that page is opened. A page that never opened the bell still
 * gets its toast, and a page that unmounts cannot take the badge's feed with it.
 */
export function NotificationListener() {
    const queryClient = useQueryClient();
    const location = useLocation();

    useNotificationChannel();

    // Present for anything entered from inside the app, absent for a tab
    // dropped straight onto a URL — which is what tells a real visit apart
    // from start-up.
    const visited = navigationKeyOf(location.state);

    // The pathname alone: query params select a view of a page, they are not
    // leaving it, and re-visiting a page while filtering it is not news.
    const { pathname } = location;

    /** The last visit this mount already swept for. */
    const settled = useRef<string | null>(null);

    useEffect(() => {
        const visit = `${pathname}\n${visited ?? ""}`;

        // Strict-mode runs the effect twice for one visit; the second run must
        // not repeat the sweep the first already started.
        if (settled.current === visit) {
            return;
        }

        settled.current = visit;

        void markVisitedNotificationsRead(queryClient, pathname, {
            navigation: visited,
        });
    }, [queryClient, pathname, visited]);

    return null;
}

function navigationKeyOf(state: HistoryState | undefined): string | null {
    // oxlint-disable-next-line no-underscore-dangle
    const key = state?.__TSR_key;

    return typeof key === "string" ? key : null;
}
