import { useParams } from "@tanstack/react-router";

import { t } from "@/lib/i18n";
import { useEmployee } from "@/features/employees/hooks/use-employees";
import { EmployeeProfileForm } from "@/features/employees/components/employee-profile-form";
import { PageLayout } from "@/components/layout/page-layout";
import { ErrorPage } from "@/components/layout/error-page";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";

export function EmployeeEditPage() {
    const { id } = useParams({ from: "/protected/employees/$id/edit" });

    const {
        data: employee,
        isLoading,
        isError,
    } = useEmployee(Number(id));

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
