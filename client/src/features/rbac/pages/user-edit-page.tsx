import { useParams } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";

import { t } from "@/lib/i18n";
import { fetchUser, updateUser } from "@/features/rbac/api";
import { getApiError } from "@/lib/error-utils";
import { UserForm } from "@/features/rbac/components/user-form";
import { PageLayout } from "@/components/layout";
import { ErrorPage } from "@/components/layout";
import { PageHeader } from "@/components/layout";
import { PageSkeleton } from "@/components/layout";
import { userKeys } from "@/lib/query-keys";

export function UserEditPage() {
    const { userId } = useParams({ from: "/protected/users/$userId/edit" });
    const queryClient = useQueryClient();

    const {
        data: user,
        isLoading,
        isError,
        error,
    } = useQuery({
        queryKey: userKeys.detail(Number(userId)),
        queryFn: async () => {
            const { data } = await fetchUser(Number(userId));
            return data.data;
        },
    });

    const mutation = useMutation({
        mutationFn: (data: Parameters<typeof updateUser>[1]) =>
            updateUser(Number(userId), data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: userKeys.all });
            queryClient.invalidateQueries({ queryKey: userKeys.detail(Number(userId)) });
            toast.success(t("rbac.users.updated"));
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });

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
                    mutation.mutate(payload as Parameters<typeof updateUser>[1]);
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
