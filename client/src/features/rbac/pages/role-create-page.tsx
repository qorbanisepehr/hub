import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { t } from "@/lib/i18n";
import { createRole } from "@/features/rbac/api";
import type { CreateRoleData } from "@/features/rbac/types";
import { RoleForm } from "@/features/rbac/components/role-form";
import { getApiError } from "@/lib/error-utils";
import { PageLayout } from "@/components/layout";
import { PageHeader } from "@/components/layout";
import { roleKeys } from "@/lib/query-keys";

export function RoleCreatePage() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const createMutation = useMutation({
        mutationFn: (data: CreateRoleData) => createRole(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: roleKeys.all });
            toast.success(t("rbac.roles.created"));
            navigate({ to: "/roles" });
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });

    return (
        <PageLayout>
            <PageHeader
                title={t("rbac.roles.createTitle")}
                description={t("rbac.roles.createDescription")}
                backTo="/roles"
            />

            <RoleForm
                onSubmit={(values) => createMutation.mutate(values)}
                isPending={createMutation.isPending}
                error={getApiError(createMutation.error)}
                submitLabel={t("rbac.roles.createSubmit")}
            />
        </PageLayout>
    );
}
