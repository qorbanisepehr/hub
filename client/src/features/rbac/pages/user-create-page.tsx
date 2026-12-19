import { useNavigate } from "@tanstack/react-router";

import { t } from "@/lib/i18n";
import { useCreateUser } from "@/features/rbac/hooks/use-users";
import { UserForm } from "@/features/rbac/components/user-form";
import { PageLayout } from "@/components/layout/page-layout";
import { PageHeader } from "@/components/layout/page-header";

export function UserCreatePage() {
    const navigate = useNavigate();

    const mutation = useCreateUser();

    return (
        <PageLayout>
            <PageHeader
                title={t("rbac.users.createTitle")}
                description={t("rbac.users.createDescription")}
                backTo="/users"
            />

            <UserForm
                onSubmit={(values) => {
                    mutation.mutate(
                        {
                            ...values,
                            phone: values.phone || null,
                            username: values.username || null,
                            password: values.password as string,
                            password_confirmation:
                                values.password_confirmation as string,
                        },
                        {
                            onSuccess: () => navigate({ to: "/users" }),
                        },
                    );
                }}
                isPending={mutation.isPending}
                submitLabel={t("rbac.users.createSubmit")}
                description={t("rbac.users.createFormDescription")}
                passwordRequired
            />
        </PageLayout>
    );
}
