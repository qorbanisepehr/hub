import { useNavigate, useParams } from "@tanstack/react-router";

import { t } from "@/lib/i18n";
import { RoleForm } from "@/features/rbac/components/role-form";
import { getApiError } from "@/lib/error-utils";
import { useRole, useUpdateRole } from "@/features/rbac/hooks/use-roles";
import { PageLayout } from "@/components/layout/page-layout";
import { ErrorPage } from "@/components/layout/error-page";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";

export function RoleEditPage() {
    const { roleId } = useParams({ from: "/protected/roles/$roleId" });
    const roleIdNum = Number(roleId);
    const navigate = useNavigate();

        const { data: roleData, isLoading: roleLoading, isError } =
        useRole(roleIdNum);

    const updateMutation = useUpdateRole(roleIdNum);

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
                onSubmit={(values) =>
                    updateMutation.mutate(values, {
                        onSuccess: () => navigate({ to: "/roles" }),
                    })
                }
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
