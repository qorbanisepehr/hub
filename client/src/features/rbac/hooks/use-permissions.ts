import { useQuery, useInfiniteQuery } from "@tanstack/react-query";

import { permissionKeys } from "@/lib/query-keys";
import {
    fetchPermissions,
    fetchPermissionsPaginated,
} from "@/features/rbac/api";

export function usePermissions() {
    return useQuery({
        queryKey: permissionKeys.all,
        queryFn: async () => {
            const { data } = await fetchPermissions();
            return data.data;
        },
    });
}

/**
 * Infinite paginated permission options for the permission picker in the
 * permission-add modal — the same select wiring the role and employee
 * search selects use.
 */
export function usePermissionsSearch(search: string, perPage: number) {
    return useInfiniteQuery({
        queryKey: permissionKeys.search(search),
        queryFn: async ({ pageParam = 1 }) => {
            const res = await fetchPermissionsPaginated({
                filter: search || undefined,
                page: pageParam,
                per_page: perPage,
            });
            return res.data;
        },
        getNextPageParam: (lastPage) => {
            if (lastPage.meta.current_page < lastPage.meta.last_page) {
                return lastPage.meta.current_page + 1;
            }
            return undefined;
        },
        initialPageParam: 1,
    });
}
