import { useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { fetchEmployee } from "@/features/employees/api";
import { t } from "@/lib/i18n";
import { EmployeeProfileForm } from "@/features/employees/components/employee-profile-form";
import { PageLayout } from "@/components/layout";
import { ErrorPage } from "@/components/layout";
import { PageHeader } from "@/components/layout";
import { PageSkeleton } from "@/components/layout";
import { employeeKeys } from "@/lib/query-keys";

export function EmployeeEditPage() {
    const { id } = useParams({ from: "/protected/employees/$id/edit" });

    const {
        data: employee,
        isLoading,
        isError,
    } = useQuery({
        queryKey: employeeKeys.detail(Number(id)),
        queryFn: async () => {
            const { data } = await fetchEmployee(Number(id));
            return data.data;
        },
    });

    if (isLoading) {
        return <PageSkeleton />;
    }

    if (isError) {
        return (
            <ErrorPage
                title={t("employees.list.loadError")}
                homeTo="/employees"
                homeLabel={t("employees.list.backToList")}
            />
        );
    }

    if (!employee) {
        return (
            <ErrorPage
                status={404}
                title={t("employees.list.notFound")}
                homeTo="/employees"
                homeLabel={t("employees.list.backToList")}
            />
        );
    }

    return (
        <PageLayout>
            {/* The final-submit toolbar lives in the header (drops below the
                title on narrow screens via PageHeader's flex-wrap). */}
            <EmployeeProfileForm
                key={employee.id}
                employee={employee}
                header={(actions) => (
                    <PageHeader
                        title={t("employees.list.profileTitle")}
                        description={t("employees.list.profileDescription", { first: employee.first_name, last: employee.last_name, code: employee.personnel_code })}
                        backTo="/employees"
                    >
                        {actions}
                    </PageHeader>
                )}
            />
        </PageLayout>
    );
}
