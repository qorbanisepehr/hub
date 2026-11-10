import { useEffect, useState } from "react";

import { getEcho } from "@/lib/echo";

export type RealtimeStatus = "connected" | "connecting" | "offline";

const STATUS_OF: Record<string, RealtimeStatus> = {
    connected: "connected",
    connecting: "connecting",
    failed: "offline",
    disconnected: "offline",
};

/**
 * Whether live updates are actually arriving right now.
 *
 * Exists because a missing socket is otherwise invisible: the bell keeps its
 * count and the poll keeps it approximately right, so nothing on screen says
 * that "instantly" stopped being true. Surfacing it turns a silent degradation
 * into a fact the person can see and wait out.
 *
 * `offline` covers both "Reverb is not configured" and "the connection failed".
 * From the reader's side they are the same thing - updates are not live - and
 * they fall back to the same behaviour.
 */
export function useRealtimeStatus(): RealtimeStatus {
    const [status, setStatus] = useState<RealtimeStatus>(readStatus);

    useEffect(() => {
        const echo = getEcho();

        if (!echo) {
            return;
        }

        setStatus(readStatus());

        const off = echo.connector.onConnectionChange?.(() => {
            setStatus(readStatus());
        });

        // A tab that was asleep can come back holding a socket the server has
        // already dropped; asking again on focus is the cheap way to notice.
        const onFocus = (): void => setStatus(readStatus());
        window.addEventListener("focus", onFocus);

        return () => {
            off?.();
            window.removeEventListener("focus", onFocus);
        };
    }, []);

    return status;
}

function readStatus(): RealtimeStatus {
    const echo = getEcho();

    if (!echo) {
        return "offline";
    }

    return STATUS_OF[echo.connectionStatus()] ?? "connecting";
}
