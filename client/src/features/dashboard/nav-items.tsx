import type { ReactNode } from "react";
import IconClipboardList from "@tabler/icons-react/icons/IconClipboardList";
import IconClipboardText from "@tabler/icons-react/icons/IconClipboardText";
import IconDashboard from "@tabler/icons-react/icons/IconDashboard";
import IconFileImport from "@tabler/icons-react/icons/IconFileImport";
import IconFileCv from "@tabler/icons-react/icons/IconFileCv";
import IconFileText from "@tabler/icons-react/icons/IconFileText";
import IconHierarchy2 from "@tabler/icons-react/icons/IconHierarchy2";
import IconIdBadge2 from "@tabler/icons-react/icons/IconIdBadge2";
import IconInbox from "@tabler/icons-react/icons/IconInbox";
import IconListDetails from "@tabler/icons-react/icons/IconListDetails";
import IconMasksTheater from "@tabler/icons-react/icons/IconMasksTheater";
import IconPalette from "@tabler/icons-react/icons/IconPalette";
import IconSettings from "@tabler/icons-react/icons/IconSettings";
import IconShield from "@tabler/icons-react/icons/IconShield";
import IconTag from "@tabler/icons-react/icons/IconTag";
import IconUsers from "@tabler/icons-react/icons/IconUsers";
import IconGavel from "@tabler/icons-react/icons/IconGavel";
import IconRobot from "@tabler/icons-react/icons/IconRobot";

import { PERMISSIONS } from "@/lib/permissions";
import { t } from "@/lib/i18n";

export interface NavItem {
    title: string;
    /** Leaf link. Omitted on pure grouping nodes (collapsible only). */
    url?: string;
    icon?: ReactNode;
    permission?: string | string[];
    search?: Record<string, unknown>;
    children?: NavItem[];
}

/**
 * Single source of truth for the app's navigation tree. Consumed by the
 * sidebar (multi-level rendering) and the breadcrumb resolver, so both
 * always agree on section names and paths.
 */
export const NAV_ITEMS: NavItem[] = [
    { title: t("common.dashboard"), url: "/dashboard", icon: <IconDashboard /> },
    {
        title: t("dashboard.nav.employees"),
        url: "/employees",
        icon: <IconIdBadge2 />,
        permission: PERMISSIONS.EMPLOYEE_LIST,
    },
    {
        title: t("dashboard.nav.users"),
        url: "/users",
        icon: <IconUsers />,
        permission: PERMISSIONS.USER_VIEW,
    },
    {
        title: t("dashboard.nav.roles"),
        icon: <IconMasksTheater />,
        permission: PERMISSIONS.ROLE_VIEW,
        children: [
            {
                title: t("dashboard.nav.rolesList"),
                url: "/roles",
                icon: <IconListDetails />,
            },
            {
                title: t("dashboard.nav.orgChart"),
                url: "/roles/chart",
                icon: <IconHierarchy2 />,
            },
        ],
    },
    {
        title: t("dashboard.nav.cvBank"),
        url: "/cvs",
        icon: <IconFileCv />,
        permission: PERMISSIONS.CV_VIEW,
    },
    {
        title: t("dashboard.nav.questionnaires"),
        url: "/questionnaires",
        icon: <IconClipboardText />,
        permission: PERMISSIONS.QUESTIONNAIRE_VIEW,
    },
    {
        title: t("dashboard.nav.settings"),
        icon: <IconSettings />,
        permission: [
            PERMISSIONS.DOCUMENT_CATEGORY_VIEW,
            PERMISSIONS.DOCUMENT_CATEGORY_MANAGE,
            PERMISSIONS.BRANDING_VIEW,
            PERMISSIONS.BRANDING_MANAGE,
            PERMISSIONS.FORM_OPTIONS_VIEW,
            PERMISSIONS.FORM_OPTIONS_MANAGE,
            PERMISSIONS.EMPLOYEE_IMPORT,
            PERMISSIONS.TAG_VIEW,
            PERMISSIONS.TAG_MANAGE,
            PERMISSIONS.AI_PROVIDER_VIEW,
            PERMISSIONS.AI_PROVIDER_MANAGE,
        ],
        children: [
            {
                title: t("dashboard.nav.branding"),
                url: "/settings/branding",
                icon: <IconPalette />,
                permission: [PERMISSIONS.BRANDING_VIEW, PERMISSIONS.BRANDING_MANAGE],
            },
            {
                title: t("dashboard.nav.permissions"),
                url: "/settings/permissions",
                icon: <IconShield />,
                permission: [PERMISSIONS.DOCUMENT_CATEGORY_VIEW, PERMISSIONS.DOCUMENT_CATEGORY_MANAGE],
            },
            {
                title: t("dashboard.nav.formOptions"),
                url: "/settings/form-options",
                icon: <IconListDetails />,
                permission: [PERMISSIONS.FORM_OPTIONS_VIEW, PERMISSIONS.FORM_OPTIONS_MANAGE],
            },
            {
                title: t("dashboard.nav.imports"),
                url: "/settings/imports",
                icon: <IconFileImport />,
                permission: PERMISSIONS.EMPLOYEE_IMPORT,
            },
            {
                title: t("dashboard.nav.tags"),
                url: "/settings/tags",
                icon: <IconTag />,
                permission: [PERMISSIONS.TAG_VIEW, PERMISSIONS.TAG_MANAGE],
            },
            {
                title: t("dashboard.nav.ai"),
                url: "/settings/ai",
                icon: <IconRobot />,
                permission: [PERMISSIONS.AI_PROVIDER_VIEW, PERMISSIONS.AI_PROVIDER_MANAGE],
            },
            {
                // Beside AI rather than under a document heading: this is a
                // cross-domain setting like the AI registry, not part of the
                // board-meeting feature it happens to be used by first.
                title: t("dashboard.nav.exportTemplates"),
                url: "/settings/templates",
                icon: <IconFileText />,
                permission: [
                    PERMISSIONS.EXPORT_TEMPLATE_VIEW,
                    PERMISSIONS.EXPORT_TEMPLATE_MANAGE,
                ],
            },
        ],
    },
    {
        title: t("dashboard.nav.auditLog"),
        url: "/audit",
        icon: <IconClipboardList />,
        permission: PERMISSIONS.AUDIT_VIEW,
    },
    // The attendance report stays out of the menu on purpose: it renders
    // the fake Rahkaran gateway (a presentation mockup), so pointing daily
    // users at it would advertise a feature that does not exist yet. The
    // route, its permission and its breadcrumb remain — the page stays
    // reachable by URL for demos, and it rejoins this list once a real
    // attendance integration is chosen.
    {
        title: t("dashboard.nav.cartable"),
        url: "/reports/unified-inbox",
        icon: <IconInbox />,
        permission: PERMISSIONS.REPORT_UNIFIED_INBOX_VIEW,
    },
    {
        title: t("dashboard.nav.boardMeetings"),
        url: "/board-meetings",
        icon: <IconGavel />,
        permission: PERMISSIONS.BOARD_MEETING_VIEW,
    },
];

export interface FlatNavItem {
    title: string;
    url: string;
    /** Ancestor titles, outermost first. Groups may have no URL of their own. */
    parents: Array<{ title: string; url?: string }>;
}

/** Flatten the tree into linkable entries carrying their lineage. */
export function flattenNavItems(items: NavItem[]): FlatNavItem[] {
    const flat: FlatNavItem[] = [];

    const walk = (nodes: NavItem[], parents: FlatNavItem["parents"]) => {
        for (const item of nodes) {
            if (item.url !== undefined) {
                flat.push({
                    title: item.title,
                    url: item.url,
                    parents,
                });
            }

            if (item.children) {
                walk(
                    item.children,
                    item.title
                        ? [...parents, { title: item.title, url: item.url }]
                        : parents,
                );
            }
        }
    };

    walk(items, []);

    return flat;
}
