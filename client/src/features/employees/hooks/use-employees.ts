import {
    useMutation,
    useQuery,
    useQueryClient,
    useInfiniteQuery,
} from "@tanstack/react-query";
import { toast } from "sonner";

import { employeeKeys } from "@/lib/query-keys";
import { getApiError } from "@/lib/error-utils";
import { t } from "@/lib/i18n";
import { PAGINATION } from "@/lib/constants";
import {
    createEmployee,
    deleteEmployee,
    fetchEmployee,
    fetchEmployeeExportFields,
    fetchEmployees,
    updateEmployee,
} from "../api";
import type { EmployeeListParams } from "../api";
import type { EmployeeBaseFormData } from "@/features/employees/types";

/**
 * Server-paginated employee list (employees-page). Params mirror the
 * URL-driven state from `useDataTableUrlState` — the query key changes
 * exactly when the request does.
 */
export function useEmployeesList(params: EmployeeListParams) {
    return useQuery({
        queryKey: employeeKeys.list(params as Record<string, unknown>),
        queryFn: async () => {
            const { data } = await fetchEmployees(params);
            return data;
        },
    });
}

/** One employee's full profile row (view/edit pages). */
export function useEmployee(employeeId: number) {
    return useQuery({
        queryKey: employeeKeys.detail(employeeId),
        queryFn: async () => {
            const { data } = await fetchEmployee(employeeId);
            return data.data;
        },
    });
}

/** Infinite employee options for search pickers. */
export function useEmployeeSearchSelect(search: string) {
    return useInfiniteQuery({
        queryKey: employeeKeys.select(search),
        queryFn: async ({ pageParam = 1 }) => {
            const { data: response } = await fetchEmployees({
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

/** The exporter's selectable fields, loaded only while its dialog is open. */
export function useEmployeeExportFields(enabled: boolean) {
    return useQuery({
        queryKey: employeeKeys.exportFields(),
        enabled,
        staleTime: 5 * 60 * 1000,
        queryFn: async () => {
            const { data } = await fetchEmployeeExportFields();
            return data.data;
        },
    });
}

export function useCreateEmployee() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: EmployeeBaseFormData) => createEmployee(data),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: employeeKeys.all,
            });
            toast.success(t("employees.list.created"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });
}

export function useDeleteEmployee(employeeId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => deleteEmployee(employeeId),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: employeeKeys.all,
            });
            toast.success(t("employees.list.deleted"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });
}

/**
 * Attach or detach the linked user account (linked-user section): a
 * targeted wrapper over updateEmployee({ user_id }) with its own wording,
 * so the section's mutation stays one line.
 */
export function useLinkEmployeeUser(employeeId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (userId: number | null) =>
            updateEmployee(employeeId, { user_id: userId }),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: employeeKeys.detail(employeeId),
            });
            toast.success(t("employees.linkedUser.updated"));
        },
        onError: (error: unknown) => {
            toast.error(getApiError(error));
        },
    });
}
