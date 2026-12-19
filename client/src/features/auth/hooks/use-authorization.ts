import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { fetchEffectivePermissions } from "@/features/auth/api";
import { authKeys } from "@/lib/query-keys";
import type { AuthorizationResponse } from "@/features/auth/types";

const EMPTY_PERMISSIONS: AuthorizationResponse["permissions"] = {};

export function useAuthorization() {
    const { user } = useAuth();
    const activeRoleId = user?.active_role_id ?? null;

    const { data, isLoading } = useQuery({
        queryKey: [...authKeys.authorization(), activeRoleId],
        queryFn: async () => {
            const res = await fetchEffectivePermissions();
            return res.data.data as AuthorizationResponse;
        },
        enabled: !!user,
        staleTime: 60_000,
    });

    const isSuperAdmin = user?.is_super_admin ?? false;
    const permissions = useMemo(
        () => data?.permissions ?? EMPTY_PERMISSIONS,
        [data],
    );

    const can = useCallback(
        (permission: string): boolean =>
            isSuperAdmin || (permissions[permission]?.allowed ?? false),
        [isSuperAdmin, permissions],
    );
    const canAny = useCallback(
        (names: string[]) => names.some(can),
        [can],
    );
    const canAll = useCallback(
        (names: string[]) => names.every(can),
        [can],
    );

    return {
        role: data?.role ?? null,
        permissions,
        can,
        canAny,
        canAll,
        isLoading,
    };
}
