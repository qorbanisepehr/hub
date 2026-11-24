import {
    useMutation,
    useQuery,
    useQueryClient,
    useInfiniteQuery,
} from "@tanstack/react-query";
import { toast } from "sonner";

import { userKeys } from "@/lib/query-keys";
import { getApiError } from "@/lib/error-utils";
import { t } from "@/lib/i18n";
import { PAGINATION } from "@/lib/constants";
import {
    assignUserRole,
    createUser,
    fetchUser,
    fetchUserAuthorization,
    fetchUserRoles,
    fetchUsers,
    removeUserRole,
    switchActiveRole,
    updateUser,
} from "../api";
import type { UserListParams } from "../api";

/**
 * Server-paginated user list (users-page). The params object is the
 * URL-driven state produced by `useDataTableUrlState`, so the query key
 * changes exactly when the request does.
 */
export function useUsers(params: UserListParams) {
    return useQuery({
        queryKey: userKeys.list(params as Record<string, unknown>),
        queryFn: async () => {
            const { data } = await fetchUsers(params);
            return data;
        },
    });
}

/** One user's profile row (view/edit pages). */
export function useUser(userId: number) {
    return useQuery({
        queryKey: userKeys.detail(userId),
        queryFn: async () => {
            const { data } = await fetchUser(userId);
            return data.data;
        },
    });
}

/** One user's effective authorization tree. */
export function useUserAuthorization(userId: number) {
    return useQuery({
        queryKey: userKeys.authorization(userId),
        queryFn: async () => {
            const res = await fetchUserAuthorization(userId);
            return res.data.data;
        },
    });
}

/** The roles currently attached to one user. */
export function useUserRoles(userId: number, enabled = true) {
    return useQuery({
        queryKey: userKeys.roles(userId),
        enabled,
        queryFn: async () => {
            const { data } = await fetchUserRoles(userId);
            return data;
        },
    });
}

/**
 * Infinite user options for search pickers. Same wiring the role and
 * employee selects use, so pagination behavior stays identical.
 */
export function useUserSearchSelect(search: string, hasEmployee?: boolean) {
    return useInfiniteQuery({
        queryKey: userKeys.select(search, hasEmployee),
        queryFn: async ({ pageParam = 1 }) => {
            const { data: response } = await fetchUsers({
                filter: search || undefined,
                has_employee: hasEmployee,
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

export function useCreateUser() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createUser,
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: userKeys.all });
            toast.success(t("rbac.users.created"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });
}

export function useUpdateUser(userId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Parameters<typeof updateUser>[1]) =>
            updateUser(userId, data),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: userKeys.all });
            void queryClient.invalidateQueries({
                queryKey: userKeys.detail(userId),
            });
            toast.success(t("rbac.users.updated"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });
}

export function useAssignUserRole(userId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ roleId, active }: { roleId: number; active: boolean }) =>
            assignUserRole(userId, roleId, active),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: userKeys.roles(userId),
            });
            void queryClient.invalidateQueries({ queryKey: userKeys.all });
            void queryClient.invalidateQueries({
                queryKey: userKeys.detail(userId),
            });
            toast.success(t("rbac.users.assignSuccess"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });
}

export function useRemoveUserRole(userId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (roleId: number) => removeUserRole(userId, roleId),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: userKeys.roles(userId),
            });
            void queryClient.invalidateQueries({ queryKey: userKeys.all });
            void queryClient.invalidateQueries({
                queryKey: userKeys.detail(userId),
            });
            toast.success(t("rbac.users.removeSuccess"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });
}

export function useSwitchActiveRole(userId: number) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (roleId: number) => switchActiveRole(userId, roleId),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: userKeys.roles(userId),
            });
            void queryClient.invalidateQueries({ queryKey: userKeys.all });
            void queryClient.invalidateQueries({
                queryKey: userKeys.detail(userId),
            });
            toast.success(t("rbac.users.activeRoleSwitched"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });
}
