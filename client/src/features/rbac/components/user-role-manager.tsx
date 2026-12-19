import { useState } from "react";
import IconCheck from "@tabler/icons-react/icons/IconCheck";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconMasksTheater from "@tabler/icons-react/icons/IconMasksTheater";
import IconPlus from "@tabler/icons-react/icons/IconPlus";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/layout/empty-state";
import { t } from "@/lib/i18n";
import { RoleSearchSelect } from "@/features/rbac/components/role-search-select";
import {
    useAssignUserRole,
    useRemoveUserRole,
    useSwitchActiveRole,
    useUserRoles,
} from "@/features/rbac/hooks/use-users";
import { PermissionGuard } from "@/features/auth/components/permission-guard";
import { PERMISSIONS } from "@/lib/permissions";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import type { Role } from "@/features/rbac/types";

type UserRoleManagerProps = {
    userId: number;
    onRolesChanged?: () => void;
};

export function UserRoleManager({
    userId,
    onRolesChanged,
}: UserRoleManagerProps) {
    const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);

    const { data: userRoles, isLoading: rolesLoading } = useUserRoles(userId);

    const assignMutation = useAssignUserRole(userId);
    const removeMutation = useRemoveUserRole(userId);
    const switchMutation = useSwitchActiveRole(userId);

    const notifyRolesChanged = () => onRolesChanged?.();

    const assignedRoleIds = new Set(userRoles?.roles?.map((r) => r.id) ?? []);

    const handleAssign = () => {
        if (!selectedRoleId) return;
        assignMutation.mutate(
                    { roleId: selectedRoleId, active: false },
                    {
                        onSuccess: () => {
                            setSelectedRoleId(null);
                            notifyRolesChanged();
                        },
                    },
                );
    };

    if (rolesLoading) {
        return (
            <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                    // oxlint-disable-next-line react/no-array-index-key -- static skeleton placeholders
                    <Skeleton key={i} className="h-14 w-full rounded-lg" />
                ))}
            </div>
        );
    }

    const roles = userRoles?.roles ?? [];
    const activeRoleId = userRoles?.active_role?.id;

    return (
        <Card>
            <CardContent className="p-0">
                {/* Assigned roles list */}
                {roles.length > 0 ? (
                    <div className="divide-y">
                        {roles.map((role) => {
                            const isActive = activeRoleId === role.id;
                            return (
                                <div
                                    key={role.id}
                                    className="relative flex items-center justify-between px-4 py-3"
                                >
                                    <div className="flex items-center gap-3">
                                        <PermissionGuard permission={PERMISSIONS.USER_ASSIGN_ROLES}>
                                            {isActive ? (
                                                <span className="inline-flex size-6 items-center justify-center bg-primary text-primary-foreground rounded">
                                                    <IconCheck className="size-4" />
                                                </span>
                                            ) : (
                                                <Button
                                                    variant="outline"
                                                    size="icon-xs"
                                                    onClick={() =>
                                                        switchMutation.mutate(
                                                            role.id,
                                                            {
                                                                onSuccess:
                                                                    notifyRolesChanged,
                                                            },
                                                        )
                                                    }
                                                    className="cursor-pointer"
                                                >
                                                    <IconCheck className="size-4" />
                                                </Button>
                                            )}
                                        </PermissionGuard>
                                        <span className="text-sm font-medium">
                                            {role.display_name}
                                        </span>
                                    </div>
                                    <div className="relative flex items-center gap-1">
                                        <ConfirmDeleteButton
                                            onConfirm={() =>
                                                removeMutation.mutate(role.id, {
                                                    onSuccess: notifyRolesChanged,
                                                })
                                            }
                                            isPending={removeMutation.isPending}
                                            iconOnly
                                            size="icon-sm"
                                            variant="ghost"
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <EmptyState
                        icon={IconMasksTheater}
                        message={t("rbac.shared.noRoleAssigned")}
                        variant="compact"
                    />
                )}

                {/* Add role section */}
                <PermissionGuard permission={PERMISSIONS.USER_ASSIGN_ROLES}>
                    {roles.length > 0 && <div className="border-t" />}
                    <div className="flex items-center gap-2 px-4 py-3">
                        <RoleSearchSelect
                            value={selectedRoleId}
                            onChange={(role: Role | null) =>
                                setSelectedRoleId(role?.id ?? null)
                            }
                            excludeIds={[...assignedRoleIds]}
                            placeholder={t("rbac.users.selectRolePlaceholder")}
                            className="w-full"
                        />
                        <Button
                            onClick={handleAssign}
                            disabled={
                                !selectedRoleId || assignMutation.isPending
                            }
                            size="sm"
                        >
                            {assignMutation.isPending ? (
                                <IconLoader2 className="size-4 animate-spin" />
                            ) : (
                                <IconPlus className="size-4" />
                            )}
                            {t("rbac.users.assign")}
                        </Button>
                    </div>
                </PermissionGuard>
            </CardContent>
        </Card>
    );
}
