import { useMemo, useRef } from "react";
import IconBrain from "@tabler/icons-react/icons/IconBrain";
import IconFileImport from "@tabler/icons-react/icons/IconFileImport";
import IconFileTypography from "@tabler/icons-react/icons/IconFileTypography";
import IconListDetails from "@tabler/icons-react/icons/IconListDetails";
import IconPalette from "@tabler/icons-react/icons/IconPalette";
import IconShieldLock from "@tabler/icons-react/icons/IconShieldLock";
import IconTag from "@tabler/icons-react/icons/IconTag";
import { Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import { PageLayout } from "@/components/layout/page-layout";
import { PageHeader } from "@/components/layout/page-header";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
// vertical rail removed in favour of a top segmented nav
import { usePermission } from "@/features/auth/components/permission-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { t } from "@/lib/i18n";

export function SettingsPage() {
    const pathname = useRouterState({ select: (s) => s.location.pathname });
    const navigate = useNavigate();

    const canBranding = usePermission([
        PERMISSIONS.BRANDING_VIEW,
        PERMISSIONS.BRANDING_MANAGE,
    ]);
    const canPermissions = usePermission([
        PERMISSIONS.DOCUMENT_CATEGORY_VIEW,
        PERMISSIONS.DOCUMENT_CATEGORY_MANAGE,
    ]);
    const canFormOptions = usePermission([
        PERMISSIONS.FORM_OPTIONS_VIEW,
        PERMISSIONS.FORM_OPTIONS_MANAGE,
    ]);
    const canImports = usePermission([PERMISSIONS.EMPLOYEE_IMPORT]);
    const canTags = usePermission([
        PERMISSIONS.TAG_VIEW,
        PERMISSIONS.TAG_MANAGE,
    ]);
    const canAi = usePermission([
        PERMISSIONS.AI_PROVIDER_VIEW,
        PERMISSIONS.AI_PROVIDER_MANAGE,
    ]);
    const canTemplates = usePermission([
        PERMISSIONS.EXPORT_TEMPLATE_VIEW,
        PERMISSIONS.EXPORT_TEMPLATE_MANAGE,
    ]);

    const activeTab = pathname.endsWith("/branding")
        ? "branding"
        : pathname.endsWith("/permissions")
          ? "permissions"
          : pathname.endsWith("/form-options")
            ? "form-options"
            : pathname.endsWith("/imports")
              ? "imports"
              : pathname.endsWith("/templates")
                ? "templates"
                : pathname.endsWith("/tags")
                  ? "tags"
                  : pathname.endsWith("/ai")
                    ? "ai"
                    : "branding";

    const settingsTabs = useMemo(
        () => [
            ...(canBranding
                ? [
                      {
                          key: "branding",
                          label: t("settings.tabs.branding.label"),
                          icon: <IconPalette className="size-5" />,
                          description: t("settings.tabs.branding.description"),
                      },
                  ]
                : []),
            ...(canPermissions
                ? [
                      {
                          key: "permissions",
                          label: t("settings.tabs.permissions.label"),
                          icon: <IconShieldLock className="size-5" />,
                          description: t("settings.tabs.permissions.description"),
                      },
                  ]
                : []),
            ...(canFormOptions
                ? [
                      {
                          key: "form-options",
                          label: t("settings.tabs.formOptions.label"),
                          icon: <IconListDetails className="size-5" />,
                          description: t(
                              "settings.tabs.formOptions.description",
                          ),
                      },
                  ]
                : []),
            ...(canImports
                ? [
                      {
                          key: "imports",
                          label: t("settings.tabs.imports.label"),
                          icon: <IconFileImport className="size-5" />,
                          description: t("settings.tabs.imports.description"),
                      },
                  ]
                : []),
            ...(canTags
                ? [
                      {
                          key: "tags",
                          label: t("settings.tabs.tags.label"),
                          icon: <IconTag className="size-5" />,
                          description: t("settings.tabs.tags.description"),
                      },
                  ]
                : []),
            ...(canAi
                ? [
                      {
                          key: "ai",
                          label: t("settings.tabs.ai.label"),
                          icon: <IconBrain className="size-5" />,
                          description: t("settings.tabs.ai.description"),
                      },
                  ]
                : []),
            ...(canTemplates
                ? [
                      {
                          key: "templates",
                          label: t("settings.tabs.templates.label"),
                          icon: <IconFileTypography className="size-5" />,
                          description: t("settings.tabs.templates.description"),
                      },
                  ]
                : []),
        ],
        [
            canBranding,
            canPermissions,
            canFormOptions,
            canImports,
            canTags,
            canAi,
            canTemplates,
        ],
    );

    const contentRef = useRef<HTMLDivElement>(null);

    return (
        <PageLayout>
            <PageHeader
                title={t("settings.title")}
                description={t("settings.description")}
            />

            <Tabs
                value={activeTab}
                onValueChange={(tab) => {
                    if (tab) {
                        const target = `/settings/${tab}`;
                        void navigate({ to: target as never });
                    }
                }}
                className="grid gap-4"
            >
                <div className="sticky top-0 z-10 rounded-2xl border border-border/60 bg-card/80 p-2 shadow-sm backdrop-blur">
                    <TabsList className="flex w-full gap-1 overflow-x-auto bg-transparent p-0 scroll-fade-x no-scrollbar">
                        {settingsTabs.map((tab) => (
                            <TabsTrigger
                                key={tab.key}
                                value={tab.key}
                                className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm"
                            >
                                {tab.icon}
                                <span className="font-medium">
                                    {tab.label}
                                </span>
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </div>

                <div
                    ref={contentRef}
                    className="rounded-2xl border border-border/60 bg-card shadow-sm p-4 lg:p-6 min-w-0"
                >
                    <Outlet />
                </div>
            </Tabs>
        </PageLayout>
    );
}
