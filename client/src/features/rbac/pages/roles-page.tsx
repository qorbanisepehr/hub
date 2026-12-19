import { useEffect } from "react";
import { Link, getRouteApi } from "@tanstack/react-router";
import IconHash from "@tabler/icons-react/icons/IconHash";
import IconPlus from "@tabler/icons-react/icons/IconPlus";
import IconRefresh from "@tabler/icons-react/icons/IconRefresh";
import IconUserCog from "@tabler/icons-react/icons/IconUserCog";

import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { useQueryClient } from "@tanstack/react-query";
import type { RoleListParams } from "@/features/rbac/api";
import { RoleRowActions, getRoleColumns } from "@/features/rbac/columns";
import { PERMISSIONS } from "@/lib/permissions";
import { DataTablePage } from "@/components/data-table/data-table-page";
import { RecordCard, RecordCardGrid } from "@/components/data-table/record-card";
import { TABLE_AND_CARD_VIEWS, useListView } from "@/components/data-table/list-view";
import { ListPageHeader } from "@/components/layout/list-page-header";
import {
    useDataTable,
    useDataTableUrlState,
} from "@/hooks/use-data-table-page";
import type { TableColumnFilterConfig } from "@/hooks/use-table-url-state";
import { roleKeys } from "@/lib/query-keys";
import {
    useDeleteRole,
    useRolesList,
    useToggleRole,
} from "@/features/rbac/hooks/use-roles";

const route = getRouteApi("/protected/roles");

const COLUMN_FILTERS: TableColumnFilterConfig[] = [
    {
        columnId: "is_active",
        searchKey: "is_active",
        type: "string",
        serialize: (v) =>
            v === "true" ? true : v === "false" ? false : undefined,
        deserialize: (v) =>
            typeof v === "boolean" ? (v ? "true" : "false") : v,
    },
];

export function RolesPage() {
    const queryClient = useQueryClient();
    const search = route.useSearch();
    const navigate = route.useNavigate();

    const listView = useListView({ search, navigate });

    const url = useDataTableUrlState({
        search: search as unknown as Record<string, unknown>,
        navigate,
        urlState: {
            sorting: {
                defaultSort: "display_name",
                defaultOrder: "asc",
            },
            columnFilters: COLUMN_FILTERS,
        },
    });

    const activeIsActive = url.activeValue("is_active");
    const { ensurePageInRange } = url;

        const listParams: RoleListParams = {
        page: url.pagination.pageIndex + 1,
        per_page: url.pagination.pageSize,
        sort: url.activeSort?.id,
        order: url.activeSort?.desc ? "desc" : "asc",
        filter: url.globalFilter || undefined,
        is_active:
            activeIsActive === "true"
                ? true
                : activeIsActive === "false"
                  ? false
                  : undefined,
    };

    const { data, isLoading, isError, isFetching } = useRolesList(listParams);

    const toggleMutation = useToggleRole();
    const deleteMutation = useDeleteRole();

    const columns = getRoleColumns({
        onToggle: (role) => toggleMutation.mutate(role.id),
        onDelete: (role) => deleteMutation.mutate(role.id),
        isToggling: toggleMutation.isPending,
        isDeleting: deleteMutation.isPending,
    });

    const tableData = data?.data ?? [];
    const meta = data?.meta;

    const table = useDataTable({
        columns,
        data: tableData,
        meta,
        url,
    });

    useEffect(() => {
        if (!isLoading && meta) {
            ensurePageInRange(table.getPageCount());
        }
    }, [table, ensurePageInRange, isLoading, meta]);

    return (
        <DataTablePage
            table={table}
            meta={meta}
            isLoading={isLoading}
            isError={isError}
            title={t("rbac.roles.listTitle")}
            totalLabel={t("rbac.roles.unit")}
            icon={IconUserCog}
            header={
                <ListPageHeader
                    title={t("rbac.roles.heading")}
                    description={t("rbac.roles.headingDescription")}
                    actions={[
                        {
                            label: t("rbac.roles.newRole"),
                            icon: <IconPlus className="size-4" />,
                            href: "/roles/create",
                            permission: PERMISSIONS.ROLE_CREATE,
                        },
                    ]}
                />
            }
            searchPlaceholder={t("rbac.roles.searchPlaceholder")}
            globalFilter={url.globalFilter}
            onGlobalFilterChange={url.onGlobalFilterChange}
            columnFilters={url.columnFilters}
            onColumnFiltersChange={url.onColumnFiltersChange}
            filterFields={[
                {
                    id: "is_active",
                    label: t("rbac.fields.status"),
                    type: "select",
                    options: [
                        { label: t("common.active"), value: "true" },
                        { label: t("common.inactive"), value: "false" },
                    ],
                },
            ]}
            actions={[
                {
                    id: "refresh",
                    label: t("rbac.shared.refresh"),
                    icon: IconRefresh,
                    onClick: () =>
                        queryClient.invalidateQueries({
                            queryKey: roleKeys.all,
                        }),
                    disabled: isFetching,
                },
            ]}
            emptyAction={
                <Button
                    variant="link"
                    className="mt-2"
                    nativeButton={false}
                    render={<Link to="/roles/create" />}
                >
                    {t("rbac.roles.emptyAction")}
                </Button>
            }
            onRetry={() =>
                queryClient.invalidateQueries({
                    queryKey: roleKeys.all,
                })
            }
            colSpan={columns.length}
            views={TABLE_AND_CARD_VIEWS}
            view={listView.view}
            onViewChange={listView.setView}
            renderView={(mode) =>
                mode === "card" ? (
                    <RecordCardGrid>
                        {tableData.map((role) => (
                            <RecordCard
                                key={role.id}
                                title={role.display_name}
                                subtitle={role.description ?? undefined}
                                icon={IconUserCog}
                                link={{
                                    to: "/roles/$roleId",
                                    params: { roleId: String(role.id) },
                                }}
                                badges={[
                                    {
                                        label: role.is_active
                                            ? t("common.active")
                                            : t("common.inactive"),
                                        tone: role.is_active
                                            ? "success"
                                            : "secondary",
                                    },
                                    ...(role.parent
                                        ? [
                                              {
                                                  label: role.parent
                                                      .display_name,
                                                  tone: "outline" as const,
                                              },
                                          ]
                                        : []),
                                ]}
                                actionsMenu={
                                    <RoleRowActions
                                        role={role}
                                        variant="menu"
                                        actions={{
                                            onToggle: (r) =>
                                                toggleMutation.mutate(r.id),
                                            onDelete: (r) =>
                                                deleteMutation.mutate(r.id),
                                            isToggling:
                                                toggleMutation.isPending,
                                            isDeleting:
                                                deleteMutation.isPending,
                                        }}
                                    />
                                }
                                items={[
                                    { icon: IconHash, label: role.name },
                                ]}
                            />
                        ))}
                    </RecordCardGrid>
                ) : null
            }
        />
    );
}
