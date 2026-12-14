import {
    useMutation,
    useQuery,
    useQueryClient,
    useInfiniteQuery,
} from "@tanstack/react-query";
import { toast } from "sonner";

import { roleKeys, userKeys } from "@/lib/query-keys";
import { getApiError } from "@/lib/error-utils";
import { t } from "@/lib/i18n";
import { PAGINATION } from "@/lib/constants";
import {
    assignUserRole,
    createRole,
    deleteRole,
    fetchAllRoles,
    fetchChartExportFields,
    fetchRole,
    fetchRoleOptions,
    fetchRoles,
    fetchRolesChart,
    toggleRole,
    updateRole,
} from "@/features/rbac/api";
import type { RoleListParams } from "@/features/rbac/api";

/**
 * Full roles list (plain array shape). This hook owns the
 * roleKeys.listAll() cache entry - never bind another queryFn to that key,
 * mismatched shapes were the source of `allRoles.filter is not a function`
 * crashes.
 */
export function useRoles() {
    return useQuery({
        queryKey: roleKeys.listAll(),
        queryFn: async () => {
            const { data } = await fetchAllRoles();
            return data.data;
        },
        staleTime: 5 * 60 * 1000,
    });
}

export function useRoleChart() {
    return useQuery({
        queryKey: roleKeys.chart(),
        queryFn: async () => {
            const { data } = await fetchRolesChart();
            return data.data;
        },
    });
}

/** Server-paginated role list (roles-page). */
export function useRolesList(params: RoleListParams) {
    return useQuery({
        queryKey: roleKeys.list(params as Record<string, unknown>),
        queryFn: async () => {
            const { data } = await fetchRoles(params);
            return data;
        },
    });
}

/** One role's detail row (edit page). */
export function useRole(roleId: number) {
    return useQuery({
        queryKey: roleKeys.detail(roleId),
        queryFn: async () => {
            const { data } = await fetchRole(roleId);
            return data;
        },
    });
}

/** Lightweight role options for filter bars (users-page). */
export function useRoleFilterOptions() {
    return useQuery({
        queryKey: roleKeys.filterOptions(),
        queryFn: async () => {
            const { data: response } = await fetchRoleOptions();
            return response.data;
        },
    });
}

/** Infinite role options for search pickers. */
export function useRoleSearchSelect(search: string) {
    return useInfiniteQuery({
        queryKey: roleKeys.select(search),
        queryFn: async ({ pageParam = 1 }) => {
            const { data: response } = await fetchRoles({
                filter: search || undefined,
                per_page: PAGINATION.SEARCH_PAGE_SIZE,
                page: pageParam,
            });
            return response;
        },
        getNextPageParam: (lastPage) =>
            lastPage.meta.current_page < lastPage.meta.last_page
                ? lastPage.meta.current_page + 1
                : undefined,
        initialPageParam: 1,
        staleTime: 5 * 60 * 1000,
    });
}

/** The chart exporter's selectable fields, loaded only while it is open. */
export function useChartExportFields(enabled: boolean) {
    return useQuery({
        queryKey: roleKeys.chartExportFields(),
        enabled,
        queryFn: async () => {
            const { data } = await fetchChartExportFields();
            return data.data;
        },
    });
}

export function useCreateRole() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createRole,
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: roleKeys.all });
            toast.success(t("rbac.roles.created"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });
}

export function useUpdateRole(roleId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Parameters<typeof updateRole>[1]) =>
            updateRole(roleId, data),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: roleKeys.all });
            void queryClient.invalidateQueries({
                queryKey: roleKeys.detail(roleId),
            });
            toast.success(t("rbac.roles.updated"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });
}

export function useDeleteRole() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: deleteRole,
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: roleKeys.all });
            toast.success(t("rbac.roles.deleted"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });
}

export function useToggleRole() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: toggleRole,
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: roleKeys.all });
            toast.success(t("rbac.roles.statusUpdated"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });
}

/** Attach a user to a chart role (org-chart detail modal). */
export function useAssignChartMember(roleId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (userId: number) => assignUserRole(userId, roleId),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: roleKeys.chart(),
            });
            void queryClient.invalidateQueries({ queryKey: roleKeys.all });
            void queryClient.invalidateQueries({ queryKey: userKeys.all });
            toast.success(t("rbac.chart.memberAdded"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });
}
