import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, getRouteApi } from "@tanstack/react-router";
import {
    IconPlus,
    IconRefresh,
    IconUser,
    IconUsers,
} from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { fetchUsers, fetchRoleOptions } from "@/features/rbac/api";
import { UserRowActionsCell, getUserColumns } from "@/features/rbac/user-columns";
import {
    DataTablePage,
    RecordCard,
    RecordCardGrid,
    TABLE_AND_CARD_VIEWS,
    useListView,
} from "@/components/data-table";
import { ListPageHeader } from "@/components/layout";
import {
    useDataTable,
    useDataTableUrlState,
} from "@/hooks/use-data-table-page";
import { PERMISSIONS } from "@/lib/permissions";
import { getUserDisplayName } from "@/lib/user-display";
import { roleKeys, userKeys } from "@/lib/query-keys";

const route = getRouteApi("/protected/users");

export function UsersPage() {
    const queryClient = useQueryClient();
    const search = route.useSearch();
    const navigate = route.useNavigate();

    const listView = useListView({ search, navigate });

    const url = useDataTableUrlState({
        search: search as unknown as Record<string, unknown>,
        navigate,
        urlState: {
            sorting: {
                defaultSort: "name",
                defaultOrder: "asc",
            },
            columnFilters: [
                {
                    columnId: "roles",
                    searchKey: "role",
                    type: "string",
                },
                {
                    columnId: "is_active",
                    searchKey: "is_active",
                    type: "string",
                    serialize: (v) =>
                        v === "true" ? true : v === "false" ? false : undefined,
                    deserialize: (v) =>
                        typeof v === "boolean" ? (v ? "true" : "false") : v,
                },
            ],
        },
    });

    const activeRole = url.activeValue("roles");
    const activeIsActive = url.activeValue("is_active");
    const { ensurePageInRange } = url;

    const { data, isLoading, isError, isFetching } = useQuery({
        queryKey: userKeys.list({
            page: url.pagination.pageIndex + 1,
            per_page: url.pagination.pageSize,
            sort: url.activeSort?.id,
            order: url.activeSort?.desc ? "desc" : "asc",
            filter: url.globalFilter,
            role: activeRole,
            is_active: activeIsActive,
        }),
        queryFn: async () => {
            const { data: response } = await fetchUsers({
                page: url.pagination.pageIndex + 1,
                per_page: url.pagination.pageSize,
                sort: url.activeSort?.id,
                order: url.activeSort?.desc ? "desc" : "asc",
                filter: url.globalFilter || undefined,
                role: activeRole || undefined,
                is_active:
                    activeIsActive === "true"
                        ? true
                        : activeIsActive === "false"
                          ? false
                          : undefined,
            });
            return response;
        },
    });

    const { data: rolesData } = useQuery({
        queryKey: roleKeys.filterOptions(),
        queryFn: async () => {
            const { data: response } = await fetchRoleOptions();
            return response.data;
        },
    });

    const tableData = data?.data ?? [];
    const meta = data?.meta;

    const columns = getUserColumns();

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

    const roleFilterOptions = useMemo(
        () =>
            rolesData?.map((r) => ({
                label: r.label,
                value: String(r.id),
            })) ?? [],
        [rolesData],
    );

    return (
        <DataTablePage
            table={table}
            meta={meta}
            isLoading={isLoading}
            isError={isError}
            title={t("rbac.users.listTitle")}
            totalLabel={t("rbac.users.unit")}
            icon={IconUsers}
            header={
                <ListPageHeader
                    title={t("rbac.users.heading")}
                    description={t("rbac.users.headingDescription")}
                    actions={[
                        {
                            label: t("rbac.users.newUser"),
                            icon: <IconPlus className="size-4" />,
                            href: "/users/create",
                            permission: PERMISSIONS.USER_CREATE,
                        },
                    ]}
                />
            }
            searchPlaceholder={t("rbac.users.searchPlaceholder")}
            globalFilter={url.globalFilter}
            onGlobalFilterChange={url.onGlobalFilterChange}
            columnFilters={url.columnFilters}
            onColumnFiltersChange={url.onColumnFiltersChange}
            filterFields={[
                ...(roleFilterOptions.length > 0
                    ? [
                          {
                              id: "roles",
                              label: t("rbac.fields.role"),
                              type: "select" as const,
                              options: roleFilterOptions,
                          },
                      ]
                    : []),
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
                            queryKey: userKeys.all,
                        }),
                    disabled: isFetching,
                },
            ]}
            emptyAction={
                <Button
                    variant="link"
                    className="mt-2"
                    nativeButton={false}
                    render={<Link to="/users/create" />}
                >
                    {t("rbac.users.emptyAction")}
                </Button>
            }
            onRetry={() =>
                queryClient.invalidateQueries({
                    queryKey: userKeys.all,
                })
            }
            colSpan={columns.length}
            views={TABLE_AND_CARD_VIEWS}
            view={listView.view}
            onViewChange={listView.setView}
            renderView={(mode) =>
                mode === "card" ? (
                    <RecordCardGrid>
                        {tableData.map((user) => (
                            <RecordCard
                                key={user.id}
                                title={getUserDisplayName(user)}
                                subtitle={user.email}
                                icon={IconUser}
                                link={{
                                    to: "/users/$userId",
                                    params: { userId: String(user.id) },
                                }}
                                actionsMenu={
                                    <UserRowActionsCell user={user} />
                                }
                                badges={[
                                    {
                                        label: user.is_active
                                            ? t("common.active")
                                            : t("common.inactive"),
                                        tone: user.is_active
                                            ? "success"
                                            : "secondary",
                                    },
                                    ...(user.roles ?? []).map((role) => ({
                                        label: role.display_name,
                                        tone:
                                            user.active_role?.id === role.id
                                                ? ("default" as const)
                                                : ("outline" as const),
                                    })),
                                ]}
                            />
                        ))}
                    </RecordCardGrid>
                ) : null
            }
        />
    );
}
