import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { useSelector } from "@tanstack/react-store";
import IconPencil from "@tabler/icons-react/icons/IconPencil";
import { isAxiosError } from "axios";

import { Button } from "@/components/ui/button";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { DocumentPrintMenu } from "@/components/shared/document-print-menu";
import { fetchEmployeeDocument } from "@/features/employees/api";
import { getApiError } from "@/lib/error-utils";
import { t } from "@/lib/i18n";
import { useDeleteEmployee, useEmployee } from "@/features/employees/hooks/use-employees";
import { EmployeeProfileView } from "@/features/employees/components/employee-profile-view";
import { profileViewStore } from "@/features/employees/profile-view-store";
import { ViewSkeleton } from "@/components/layout/view-skeleton";
import { PageLayout } from "@/components/layout/page-layout";
import { ErrorPage } from "@/components/layout/error-page";
import { PageHeader } from "@/components/layout/page-header";

export function EmployeeViewPage() {
    const { id } = useParams({ from: "/protected/employees/$id" });
    const navigate = useNavigate();
    const employeeId = Number(id);
    // The active view tab deep-links the edit button: the edit form opens on
    // the same keyed hash section the user was reading (#contracts, ...).
    // Written by EmployeeProfileView into the shared profile-view store.
    const activeTabKey = useSelector(profileViewStore, (s) => s.activeTab);

    const {
        data: employee,
        isLoading,
        isError,
        error,
    } = useEmployee(employeeId);

    const deleteMutation = useDeleteEmployee(employeeId);

    if (isLoading) {
        return <ViewSkeleton leftRows={6} columns={1} />;
    }

    if (isError) {
        const status = isAxiosError(error) ? error.response?.status : undefined;

        return (
            <ErrorPage
                status={status}
                title={getApiError(error) ?? undefined}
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
            <PageHeader
                title={`${employee.first_name} ${employee.last_name}`}
                description={t("employees.list.codePrefix", { code: employee.personnel_code })}
                backTo="/employees"
            >
                <div className="flex items-center gap-2">
                    {/* Gated like this page itself (employee.view): whoever can
                        read the profile server-side can print it. Field-access
                        denies are applied inside the document. */}
                    <DocumentPrintMenu
                        filenamePrefix={`employee-profile-${employee.id}`}
                        fetchDocument={(format) =>
                            fetchEmployeeDocument(employee.id, format)
                        }
                    />
                    {employee.capabilities.edit && (
                        <Button
                            variant="outline"
                            nativeButton={false}
                            render={
                                <Link
                                    to="/employees/$id/edit"
                                    params={{ id: String(employee.id) }}
                                    hash={activeTabKey ?? true}
                                />
                            }
                        >
                            <IconPencil className="size-4" />
                            {t("common.edit")}
                        </Button>
                    )}
                    {employee.capabilities.delete && (
                        <ConfirmDeleteButton
                            onConfirm={() => deleteMutation.mutate(undefined, {
                onSuccess: () => navigate({ to: "/employees" }),
            })}
                            isPending={deleteMutation.isPending}
                        />
                    )}
                </div>
            </PageHeader>

            <EmployeeProfileView employee={employee} />
        </PageLayout>
    );
}
