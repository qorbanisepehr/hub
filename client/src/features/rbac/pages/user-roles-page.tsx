import { useParams } from "@tanstack/react-router";

import { t } from "@/lib/i18n";
import { UserRoleManager } from "@/features/rbac/components/user-role-manager";
import { PageLayout } from "@/components/layout/page-layout";
import { PageHeader } from "@/components/layout/page-header";

export function UserRolesPage() {
    const { userId } = useParams({ from: "/protected/users/$userId/roles" });
    const userIdNum = Number(userId);

    return (
        <PageLayout>
            <PageHeader
                title={t("rbac.users.manageRolesTitle")}
                description={t("rbac.users.manageRolesPageDescription")}
                backTo={`/users/${userId}`}
            />

            <UserRoleManager userId={userIdNum} />
        </PageLayout>
    );
}
