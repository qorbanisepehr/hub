import { useNavigate } from "@tanstack/react-router";

import { t } from "@/lib/i18n";
import { getApiError } from "@/lib/error-utils";
import { useCreateRole } from "@/features/rbac/hooks/use-roles";
import { RoleForm } from "@/features/rbac/components/role-form";
import { PageLayout } from "@/components/layout/page-layout";
import { PageHeader } from "@/components/layout/page-header";

export function RoleCreatePage() {
    const navigate = useNavigate();

    const createMutation = useCreateRole();

    return (
        <PageLayout>
            <PageHeader
                title={t("rbac.roles.createTitle")}
                description={t("rbac.roles.createDescription")}
                backTo="/roles"
            />

            <RoleForm
                onSubmit={(values) =>
                    createMutation.mutate(values, {
                        onSuccess: () => navigate({ to: "/roles" }),
                    })
                }
                isPending={createMutation.isPending}
                error={getApiError(createMutation.error)}
                submitLabel={t("rbac.roles.createSubmit")}
            />
        </PageLayout>
    );
}
