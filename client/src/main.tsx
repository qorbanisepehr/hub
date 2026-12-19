import "@/assets/styles/app.css";
import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { LazyMotion, MotionConfig } from "motion/react";
import { router } from "@/router";
import { queryClient } from "@/lib/query-client";
import { ErrorBoundary } from "@/components/layout/error-boundary";
import { applyInitialTheme } from "@/components/ui/theme-provider";

applyInitialTheme();

/**
 * Motion's domAnimation feature bundle (~31 kB gzip) loads as its own async
 * chunk: the entry stays lean, and the bundle is fetched in parallel with
 * the first screen. Every `m` component resolves against this provider (or
 * the home page's own static one, which wins inside that subtree).
 */
const loadDomAnimation = () =>
    import("motion/react").then((motion) => motion.domAnimation);

const rootElement = document.getElementById("app")!;
if (!rootElement.innerHTML) {
    const root = createRoot(rootElement);
    root.render(
        <StrictMode>
            <QueryClientProvider client={queryClient}>
                <ErrorBoundary>
                    {/* One Motion provider for the whole app: route
                        transitions, staggered cards and every other `m` usage
                        resolve here. The domAnimation feature bundle (no drag,
                        no layout animations) loads as a separate async chunk;
                        `strict` guarantees no component silently pulls the
                        full motion bundle into a static chunk. MotionConfig
                        makes every animation respect the user's reduced-motion
                        preference. */}
                    <LazyMotion features={loadDomAnimation} strict>
                        <MotionConfig reducedMotion="user">
                            <Suspense fallback={null}>
                                <RouterProvider router={router} />
                            </Suspense>
                        </MotionConfig>
                    </LazyMotion>
                </ErrorBoundary>
            </QueryClientProvider>
        </StrictMode>,
    );
}
