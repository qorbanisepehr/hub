import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { toast } from "sonner";

import { t } from "@/lib/i18n";
import { fetchRole, updateRole } from "@/features/rbac/api";
import type { UpdateRoleData } from "@/features/rbac/types";
import { RoleForm } from "@/features/rbac/components/role-form";
import { getApiError } from "@/lib/error-utils";
import { PageLayout } from "@/components/layout";
import { ErrorPage } from "@/components/layout";
import { PageHeader } from "@/components/layout";
import { PageSkeleton } from "@/components/layout";
import { roleKeys } from "@/lib/query-keys";

export function RoleEditPage() {
    const { roleId } = useParams({ from: "/protected/roles/$roleId" });
    const roleIdNum = Number(roleId);
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const { data: roleData, isLoading: roleLoading, isError } = useQuery({
        queryKey: roleKeys.detail(roleIdNum),
        queryFn: async () => {
            const { data } = await fetchRole(roleIdNum);
            return data;
        },
    });

    const updateMutation = useMutation({
        mutationFn: (data: UpdateRoleData) => updateRole(roleIdNum, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: roleKeys.all });
            queryClient.invalidateQueries({ queryKey: roleKeys.detail(roleIdNum) });
            toast.success(t("rbac.roles.updated"));
            navigate({ to: "/roles" });
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });

    if (roleLoading) {
        return <PageSkeleton />;
    }

    if (isError) {
        return (
            <ErrorPage
                title={t("rbac.roles.loadError")}
                homeTo="/roles"
                homeLabel={t("rbac.shared.backToList")}
            />
        );
    }

    const role = roleData?.data;

    if (!role) {
        return (
            <ErrorPage
                status={404}
                title={t("rbac.roles.notFound")}
                homeTo="/roles"
                homeLabel={t("rbac.shared.backToList")}
            />
        );
    }

    // Parent roles that would cause cycles (role's own id + immediate children)
    const excludedParentIds = [roleIdNum];
    if (role?.children) {
        for (const child of role.children) {
            excludedParentIds.push(child.id);
        }
    }

    return (
        <PageLayout>
            <PageHeader
                title={t("rbac.roles.editTitle", { name: role?.display_name })}
                description={t("rbac.roles.editDescription")}
                backTo="/roles"
            />

            <RoleForm
                defaultValues={{
                    name: role?.name ?? "",
                    display_name: role?.display_name ?? "",
                    description: role?.description ?? "",
                    parent_id: role?.parent_id ?? null,
                    inherits_permissions: role?.inherits_permissions ?? false,
                    is_active: role?.is_active ?? true,
                    type: role?.type ?? "organization",
                    access_rules:
                        role?.access_rules?.map((rule) => ({
                            permission_id: rule.permission_id,
                            effect: rule.effect,
                            priority: rule.priority,
                            is_active: rule.is_active,
                            policy: rule.policy,
                        })) ?? [],
                    matrix_managers: role?.matrix_managers ?? [],
                    requirements: {
                        min_education: role?.requirements?.min_education ?? null,
                        min_related_experience_years:
                            role?.requirements
                                ?.min_related_experience_years ?? null,
                        min_unrelated_experience_years:
                            role?.requirements
                                ?.min_unrelated_experience_years ?? null,
                        fields_of_study:
                            role?.requirements?.fields_of_study ?? [],
                        required_skills: role?.requirements?.required_skills ?? [],
                        preferred_skills:
                            role?.requirements?.preferred_skills ?? [],
                        certifications: role?.requirements?.certifications ?? [],
                        description:
                            role?.requirements?.description ?? null,
                    },
                }}
                onSubmit={(values) => updateMutation.mutate(values)}
                isPending={updateMutation.isPending}
                error={getApiError(updateMutation.error)}
                submitLabel={t("rbac.shared.saveChanges")}
                excludeParentIds={excludedParentIds}
                inheritedPermissionIds={(() => {
                    if (!role?.parent || !role.inherits_permissions) return [];
                    const parentPerms = role.parent.permissions?.map((p) => p.id) ?? [];
                    const parentGroups = role.parent.permission_groups ?? [];
                    const groupPerms = parentGroups.flatMap((g) =>
                        (g.permissions ?? []).map((p) => p.id),
                    );
                    return [...new Set([...parentPerms, ...groupPerms])];
                })()}
            />
        </PageLayout>
    );
}
