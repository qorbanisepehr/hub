import {
    createRoute,
    Outlet,
    type ErrorComponentProps,
} from "@tanstack/react-router";
import { Route as RootRoute } from "@/routes/__root";
import { t } from "@/lib/i18n";
import { AppSidebar } from "@/features/dashboard/components/app-sidebar";
import { SiteHeader } from "@/features/dashboard/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { requireAuth } from "@/features/auth/guards";
import { NotificationListener } from "@/features/notifications/components/notification-listener";
import { ensureFormOptions } from "@/features/form-options/hooks/use-form-options";
import { queryClient } from "@/lib/query-client";
import { RunActivityListener } from "@/lib/realtime/run-activity";
import { ErrorPage } from "@/components/layout/error-page";
import { PageTransition } from "@/components/motion/page-transition";
import { CommandPaletteProvider } from "@/components/command-palette/command-palette";

export const Route = createRoute({
    getParentRoute: () => RootRoute,
    id: "protected",
    beforeLoad: ({ location }) => requireAuth(location),
    // Warm the form-options dictionary so option-backed fields never flash
    // raw stored values on first paint.
    loader: () => ensureFormOptions(queryClient),
    errorComponent: ProtectedError,
    notFoundComponent: ProtectedNotFound,
    component: ProtectedLayout,
});

/**
 * Typed against the router's ErrorComponentProps (error is `unknown` there),
 * then narrowed locally — a `{ error: Error }` prop type fails contravariance
 * and is rejected by errorComponent's type.
 */
function ProtectedError({ error }: ErrorComponentProps) {
    const message =
        error instanceof Error
            ? error.message
            : typeof error === "string" && error.length > 0
              ? error
              : t("errors.unknownTitle");
    return <ErrorPage title={message} homeTo="/dashboard" />;
}

function ProtectedNotFound() {
    return <ErrorPage status={404} homeTo="/dashboard" />;
}

function ProtectedLayout() {
    return (
        <SidebarProvider
            style={
                {
                    "--sidebar-width": "calc(var(--spacing) * 72)",
                    "--header-height": "calc(var(--spacing) * 12)",
                } as React.CSSProperties
            }
        >
            <CommandPaletteProvider>
                <AppSidebar variant="inset" side="right" collapsible="icon" />
                <SidebarInset className="max-w-svw overflow-hidden md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ms-0">
                    {/* One subscription for the signed-in app: a page that was
                        never opened still knows which agents are running, and
                        an unmounted page cannot silence the rest. Mounted here
                        rather than in `main` so it starts with the session and
                        drops with it. */}
                    <RunActivityListener />
                    {/* Same reason as above, for the other user channel: the
                        feed and the "this page was opened" sweep belong to the
                        session, not to whichever page happens to be mounted. */}
                    <NotificationListener />
                    <SiteHeader />
                    {/* Route transition: each page's content fades in as it
                        mounts; staying on a page never replays it. */}
                    <PageTransition>
                        <Outlet />
                    </PageTransition>
                </SidebarInset>
            </CommandPaletteProvider>
        </SidebarProvider>
    );
}
