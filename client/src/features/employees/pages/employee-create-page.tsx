import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { EmployeeForm } from "@/features/employees/components/employee-form";
import { t } from "@/lib/i18n";
import { createEmployee } from "@/features/employees/api";
import { getApiError } from "@/lib/error-utils";
import { PageLayout } from "@/components/layout";
import { PageHeader } from "@/components/layout";
import { employeeKeys } from "@/lib/query-keys";

export function EmployeeCreatePage() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const mutation = useMutation({
        mutationFn: (data: Parameters<typeof createEmployee>[0]) =>
            createEmployee(data),
        onSuccess: ({ data }) => {
            queryClient.invalidateQueries({ queryKey: employeeKeys.all });
            toast.success(t("employees.list.created"));
            navigate({
                to: "/employees/$id/edit",
                params: { id: String(data.data.id) },
            });
        },
        onError: (err: unknown) => {
            toast.error(getApiError(err));
        },
    });

    return (
        <PageLayout>
            <PageHeader
                title={t("employees.form.newTitle")}
                description={t("employees.form.newDescription")}
                backTo="/employees"
            />

            <EmployeeForm
                onSubmit={(values) => mutation.mutate(values)}
                isPending={mutation.isPending}
                error={getApiError(mutation.error)}
            />
        </PageLayout>
    );
}
