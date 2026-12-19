import { useState } from "react";
import IconBan from "@tabler/icons-react/icons/IconBan";
import IconCheck from "@tabler/icons-react/icons/IconCheck";
import IconCircleCheck from "@tabler/icons-react/icons/IconCircleCheck";
import IconDownload from "@tabler/icons-react/icons/IconDownload";
import IconHierarchy2 from "@tabler/icons-react/icons/IconHierarchy2";
import IconUserCheck from "@tabler/icons-react/icons/IconUserCheck";
import IconUserOff from "@tabler/icons-react/icons/IconUserOff";
import IconUsers from "@tabler/icons-react/icons/IconUsers";
import { PageLayout } from "@/components/layout/page-layout";
import { PageHeader } from "@/components/layout/page-header";
import { t } from "@/lib/i18n";
import { useRoleChart } from "@/features/rbac/hooks/use-roles";
import { RoleOrgChart } from "@/features/rbac/components/org-chart";
import { Button } from "@/components/ui/button";
import type {
    ChartStatusFilter,
    ChartUserFilter,
    ChartViewMode,
} from "@/features/rbac/types";
import { ExportChartDialog } from "../components/org-chart/export-chart-dialog";

export function RoleChartPage() {
    const { data, isLoading, isError, refetch } = useRoleChart();
    const [viewMode, setViewMode] = useState<ChartViewMode>("users");
    const [userFilter, setUserFilter] = useState<ChartUserFilter>("all");
    const [statusFilter, setStatusFilter] = useState<ChartStatusFilter>("all");
    const [exportOpen, setExportOpen] = useState(false);

    return (
        <PageLayout>
            <PageHeader
                title={t("rbac.chart.title")}
                description={t("rbac.chart.description")}
            >
                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 rounded-lg border bg-background p-1 shadow-sm">
                        <Button
                            variant={viewMode === "users" ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setViewMode("users")}
                            className="gap-1.5"
                        >
                            <IconUsers className="size-3.5" />
                            {t("rbac.chart.usersView")}
                        </Button>
                        <Button
                            variant={viewMode === "roles" ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setViewMode("roles")}
                            className="gap-1.5"
                        >
                            <IconHierarchy2 className="size-3.5" />
                            {t("rbac.chart.rolesOnlyView")}
                        </Button>
                    </div>
                    <div className="flex items-center gap-1 rounded-lg border bg-background p-1 shadow-sm">
                        {(
                            [
                                {
                                    value: "all",
                                    label: t("rbac.shared.all"),
                                    icon: <IconUsers className="size-3.5" />,
                                },
                                {
                                    value: "with",
                                    label: t("rbac.chart.withUsers"),
                                    icon: (
                                        <IconUserCheck className="size-3.5" />
                                    ),
                                },
                                {
                                    value: "without",
                                    label: t("rbac.chart.noUser"),
                                    icon: <IconUserOff className="size-3.5" />,
                                },
                            ] as const
                        ).map((option) => (
                            <Button
                                key={option.value}
                                variant={
                                    userFilter === option.value
                                        ? "default"
                                        : "ghost"
                                }
                                size="sm"
                                onClick={() => setUserFilter(option.value)}
                                className="gap-1.5"
                            >
                                {option.icon}
                                {option.label}
                            </Button>
                        ))}
                    </div>
                    <div className="flex items-center gap-1 rounded-lg border bg-background p-1 shadow-sm">
                        {(
                            [
                                {
                                    value: "all",
                                    label: t("rbac.shared.all"),
                                    icon: <IconCheck className="size-3.5" />,
                                },
                                {
                                    value: "active",
                                    label: t("common.active"),
                                    icon: (
                                        <IconCircleCheck className="size-3.5" />
                                    ),
                                },
                                {
                                    value: "inactive",
                                    label: t("common.inactive"),
                                    icon: <IconBan className="size-3.5" />,
                                },
                            ] as const
                        ).map((option) => (
                            <Button
                                key={option.value}
                                variant={
                                    statusFilter === option.value
                                        ? "default"
                                        : "ghost"
                                }
                                size="sm"
                                onClick={() => setStatusFilter(option.value)}
                                className="gap-1.5"
                            >
                                {option.icon}
                                {option.label}
                            </Button>
                        ))}
                    </div>
                    <Button
                        variant="outline"
                        onClick={() => setExportOpen(true)}
                    >
                        <IconDownload className="size-4" />
                        {t("rbac.chart.exportAction")}
                    </Button>
                </div>
            </PageHeader>

            <div className="relative min-h-150 flex-1">
                <RoleOrgChart
                    roles={data ?? []}
                    isLoading={isLoading}
                    isError={isError}
                    onRetry={() => refetch()}
                    viewMode={viewMode}
                    userFilter={userFilter}
                    statusFilter={statusFilter}
                />
                <ExportChartDialog
                    open={exportOpen}
                    onOpenChange={setExportOpen}
                />
            </div>
        </PageLayout>
    );
}
