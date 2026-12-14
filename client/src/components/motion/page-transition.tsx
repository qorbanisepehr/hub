import type { ReactNode } from "react";
import { useLocation } from "@tanstack/react-router";
import { m } from "motion/react";

/** Matches the reveal easing used across the app. */
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Route transition: the new page's content fades in and rises slightly as
 * it mounts. Keyed by pathname, so navigating between pages replays the
 * entrance while staying on a page (filters, pagination, search params)
 * never remounts it — the content below the shell stays interactive.
 *
 * Enter-only by design: exit animations would require keeping both route
 * trees mounted, which costs far more than the beat of continuity it buys.
 *
 * Reduced-motion users get a plain fade (MotionConfig strips the vertical
 * transform), and `prefers-reduced-motion: reduce` skips even that via the
 * app-level MotionConfig.
 */
export function PageTransition({ children }: { children: ReactNode }) {
    const pathname = useLocation({ select: (state) => state.pathname });

    return (
        <m.div
            key={pathname}
            className="flex min-h-0 flex-1 flex-col"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
        >
            {children}
        </m.div>
    );
}
