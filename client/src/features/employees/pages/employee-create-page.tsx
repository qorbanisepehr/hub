import { useNavigate } from "@tanstack/react-router";

import { EmployeeForm } from "@/features/employees/components/employee-form";
import { t } from "@/lib/i18n";
import { getApiError } from "@/lib/error-utils";
import { useCreateEmployee } from "@/features/employees/hooks/use-employees";
import { PageLayout } from "@/components/layout/page-layout";
import { PageHeader } from "@/components/layout/page-header";

export function EmployeeCreatePage() {
    const navigate = useNavigate();

    const mutation = useCreateEmployee();

    return (
        <PageLayout>
            <PageHeader
                title={t("employees.form.newTitle")}
                description={t("employees.form.newDescription")}
                backTo="/employees"
            />

            <EmployeeForm
                onSubmit={(values) =>
                    mutation.mutate(values, {
                        onSuccess: ({ data }) =>
                            navigate({
                                to: "/employees/$id/edit",
                                params: { id: String(data.data.id) },
                            }),
                    })
                }
                isPending={mutation.isPending}
                error={getApiError(mutation.error)}
            />
        </PageLayout>
    );
}
