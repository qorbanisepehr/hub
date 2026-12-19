import { useParams } from "@tanstack/react-router";
import { isAxiosError } from "axios";

import { t } from "@/lib/i18n";
import { useUpdateUser, useUser } from "@/features/rbac/hooks/use-users";
import type { UpdateUserData } from "@/features/rbac/types";
import { getApiError } from "@/lib/error-utils";
import { UserForm } from "@/features/rbac/components/user-form";
import { PageLayout } from "@/components/layout/page-layout";
import { ErrorPage } from "@/components/layout/error-page";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";

export function UserEditPage() {
    const { userId } = useParams({ from: "/protected/users/$userId/edit" });

    const {
        data: user,
        isLoading,
        isError,
        error,
    } = useUser(Number(userId));

    const mutation = useUpdateUser(Number(userId));

    if (isLoading) {
        return <PageSkeleton />;
    }

    if (isError) {
        const status = isAxiosError(error) ? error.response?.status : undefined;

        return (
            <ErrorPage
                status={status}
                title={getApiError(error) ?? undefined}
                homeTo="/users"
                homeLabel={t("rbac.shared.backToList")}
            />
        );
    }

    if (!user) {
        return (
            <ErrorPage
                status={404}
                title={t("rbac.users.notFound")}
                homeTo="/users"
                homeLabel={t("rbac.shared.backToList")}
            />
        );
    }

    return (
        <PageLayout>
            <PageHeader
                title={t("rbac.users.editTitle")}
                description={user.name}
                backTo={`/users/${user.id}`}
            />

            <UserForm
                defaultValues={{
                    name: user.name,
                    email: user.email,
                    phone: user.phone ?? "",
                    username: user.username ?? "",
                    is_active: user.is_active,
                    password: "",
                    password_confirmation: "",
                }}
                onSubmit={(values) => {
                    const payload: Record<string, unknown> = { ...values };
                    if (!payload.password) {
                        delete payload.password;
                        delete payload.password_confirmation;
                    }
                    mutation.mutate(payload as UpdateUserData);
                }}
                isPending={mutation.isPending}
                error={getApiError(mutation.error)}
                submitLabel={t("rbac.shared.saveChanges")}
                title={t("rbac.users.identityTitle")}
                description={t("rbac.users.editIdentityDescription")}
                passwordSectionLabel={t("rbac.userForm.changePasswordSection")}
                passwordSectionDescription={t("rbac.userForm.changePasswordHint")}
            />
        </PageLayout>
    );
}
