import Echo from "laravel-echo";
import Pusher from "pusher-js";

/**
 * Echo's Pusher connector reads the runtime off `window`, which has no
 * declaration for it. Declared here, next to the only assignment.
 */
declare global {
    interface Window {
        Pusher: typeof Pusher;
    }
}

/**
 * Realtime client (architecture §30). The API stays the source of truth; the
 * channel only nudges the query cache so the bell reconciles immediately
 * instead of waiting for the next poll (§29).
 *
 * Returns null (safe no-op) when Reverb is not configured, so the 60s poll
 * keeps working on deployments without VITE_REVERB_APP_KEY.
 */
let echo: Echo<"reverb"> | null = null;

export function getEcho(): Echo<"reverb"> | null {
    if (echo) {
        return echo;
    }

    const appKey = import.meta.env.VITE_REVERB_APP_KEY;
    if (!appKey) {
        return null;
    }

    const port = Number(import.meta.env.VITE_REVERB_PORT ?? 8080);
    const forceTLS = import.meta.env.VITE_REVERB_SCHEME === "https";

    // Echo's Pusher connector needs the Pusher runtime on the window.
    window.Pusher = Pusher;

    // `/broadcasting/auth` resolves against this page's origin, so the socket
    // has to live on that same host:port or every private subscription is
    // authorized for one deployment and opened on another, and the live events
    // land nowhere while the session, auth and API keep working. In development
    // the app is always served by `php artisan serve` (the Vite dev server is
    // only linked from its HTML), and the Reverb server is configured as that
    // same app's echo endpoint — so the page origin is the right host. A
    // configured VITE_REVERB_HOST still wins for split deployments.
    const sameOrigin = window.location.hostname;
    const configured = import.meta.env.VITE_REVERB_HOST;

    echo = new Echo({
        broadcaster: "reverb",
        key: appKey,
        authEndpoint: "/api/broadcasting/auth",
        wsHost: configured ?? sameOrigin,
        wsPort: port,
        wssPort: port,
        forceTLS,
        enabledTransports: ["ws", "wss"],
    });

    return echo;
}