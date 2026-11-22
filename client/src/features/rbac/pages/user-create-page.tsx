import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { t } from "@/lib/i18n";
import { createUser } from "@/features/rbac/api";
import { UserForm } from "@/features/rbac/components/user-form";
import { getApiError } from "@/lib/error-utils";
import { PageLayout } from "@/components/layout";
import { PageHeader } from "@/components/layout";

export function UserCreatePage() {
    const navigate = useNavigate();

    const mutation = useMutation({
        mutationFn: createUser,
        onSuccess: () => {
            toast.success(t("rbac.users.created"));
            navigate({ to: "/users" });
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });

    return (
        <PageLayout>
            <PageHeader
                title={t("rbac.users.createTitle")}
                description={t("rbac.users.createDescription")}
                backTo="/users"
            />

            <UserForm
                onSubmit={(values) => {
                    mutation.mutate({
                        ...values,
                        phone: values.phone || null,
                        username: values.username || null,
                        password: values.password as string,
                        password_confirmation: values.password_confirmation as string,
                    });
                }}
                isPending={mutation.isPending}
                submitLabel={t("rbac.users.createSubmit")}
                description={t("rbac.users.createFormDescription")}
                passwordRequired
            />
        </PageLayout>
    );
}
