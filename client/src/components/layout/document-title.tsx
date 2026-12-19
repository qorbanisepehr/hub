import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";

import { authClient } from "@/features/auth/auth-client";
import { useUnreadCount } from "@/features/notifications/hooks/use-unread-count";
import { COMPANY_NAME } from "@/lib/brand";
import { resolveBreadcrumbs } from "@/lib/breadcrumbs";
import { t } from "@/lib/i18n";
import { useBranding } from "@/features/settings/hooks/use-branding";

/**
 * Static titles for the routes the breadcrumb resolver cannot name: the ones
 * outside the signed-in shell. Everything inside the shell resolves through
 * the shared nav registry and the static page-crumb map, so no route needs
 * per-page wiring here either.
 */
function pageCrumbTitle(pathname: string): string | null {
    const crumbs = resolveBreadcrumbs(pathname);
    const current = crumbs.at(-1);

    if (current) {
        return current.label;
    }

    if (pathname === "/login") {
        return t("auth.login.title");
    }

    // Public form flows: exact segment or a deeper page under it ("/cvs" is a
    // different, signed-in route and never starts with "/cv/").
    if (pathname === "/cv" || pathname.startsWith("/cv/")) {
        return t("cv.start.title");
    }

    if (pathname === "/questionnaire" || pathname.startsWith("/questionnaire/")) {
        return t("questionnaire.title");
    }

    return null;
}

/**
 * The browser tab title, kept in step with the page and the bell.
 *
 * The page half is the current breadcrumb — the same single source the
 * header trail reads — and the app half is the branding name the Blade
 * layout already titles the document with, so a name change shows up here
 * without a reload. Unread notifications prefix the count in Persian digits,
 * capped like the bell's badge; the query stays off on public and login
 * pages, where it could only ever answer 401.
 */
export function DocumentTitle() {
    const pathname = useRouterState({
        select: (state) => state.location.pathname,
    });
    const { data: branding } = useBranding();
    const authenticated = authClient.isAuthenticated();
    const unread = useUnreadCount(authenticated);
    const count = unread.data ?? 0;

    const appName = branding?.name ?? COMPANY_NAME;

    useEffect(() => {
        const page = pageCrumbTitle(pathname);
        const base = page
            ? t("tabTitle.page", { page, app: appName })
            : appName;

        document.title =
            authenticated && count > 0
                ? t("tabTitle.withUnread", {
                      count:
                          count > 99
                              ? t("notifications.bell.badgeMax")
                              : count.toLocaleString("fa-IR"),
                      title: base,
                  })
                : base;
    }, [pathname, appName, authenticated, count]);

    return null;
}
