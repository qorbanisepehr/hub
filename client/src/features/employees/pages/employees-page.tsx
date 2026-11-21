import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, getRouteApi } from "@tanstack/react-router";
import {
    IconBriefcase,
    IconCalendarEvent,
    IconDownload,
    IconEye,
    IconPencil,
    IconPlus,
    IconRefresh,
    IconUsers,
} from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import { ExportDialog, type ExportFormat } from "@/components/shared";
import {
    exportEmployees,
    fetchEmployeeExportFields,
    fetchEmployeeExportTemplate,
    fetchEmployees,
} from "@/features/employees/api";
import { employeeColumns } from "@/features/employees/columns";
import {
    employmentLabels,
    statusLabels,
    statusVariants,
} from "@/features/employees/constants";
import { useFormOptionsByGroup } from "@/features/form-options/hooks/use-form-options";
import {
    DataTablePage,
    RecordCard,
    RecordCardGrid,
    TABLE_AND_CARD_VIEWS,
    useListView,
} from "@/components/data-table";
import { ListPageHeader } from "@/components/layout";
import {
    useDataTable,
    useDataTableUrlState,
} from "@/hooks/use-data-table-page";
import { PERMISSIONS } from "@/lib/permissions";
import { toPersianDate } from "@/lib/date-format";
import { t } from "@/lib/i18n";
import { employeeKeys } from "@/lib/query-keys";
import {
    saveBlobResponse,
    exportDateStamp,
    EXPORT_MIME_TYPES,
} from "@/lib/download";

const route = getRouteApi("/protected/employees");

async function downloadEmployeeExportTemplate(format: ExportFormat) {
    // The template endpoint only serves the tabular formats; the dialog
    // disables this button while a document format is selected.
    if (format !== "xlsx" && format !== "csv") {
        return;
    }

    const response = await fetchEmployeeExportTemplate(format);

    saveBlobResponse(
        response,
        `employees-template-${exportDateStamp()}.${format}`,
        format === "csv"
            ? "text/csv;charset=utf-8"
            : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
}

export function EmployeesPage() {
    const queryClient = useQueryClient();
    const search = route.useSearch();
    const navigate = route.useNavigate();

    const [isExportOpen, setIsExportOpen] = useState(false);
    const listView = useListView({ search, navigate });

    const url = useDataTableUrlState({
        search: search as unknown as Record<string, unknown>,
        navigate,
        urlState: {
            columnFilters: [
                {
                    columnId: "employment_status",
                    searchKey: "status",
                    type: "string",
                },
                {
                    columnId: "employment_status_not",
                    searchKey: "status_not",
                    type: "string",
                },
                {
                    columnId: "employment_type",
                    searchKey: "employment_type",
                    type: "string",
                },
                {
                    columnId: "gender",
                    searchKey: "gender",
                    type: "string",
                },
                {
                    columnId: "hire_date_from",
                    searchKey: "hire_date_from",
                    type: "string",
                },
                {
                    columnId: "hire_date_to",
                    searchKey: "hire_date_to",
                    type: "string",
                },
            ],
        },
    });

    const activeStatus = url.activeValue("employment_status");
    const activeStatusNot = url.activeValue("employment_status_not");
    const activeEmploymentType = url.activeValue("employment_type");
    const activeGender = url.activeValue("gender");
    const activeHireDateFrom = url.activeValue("hire_date_from");
    const activeHireDateTo = url.activeValue("hire_date_to");
    const { ensurePageInRange } = url;

    const statusFilterOptions = [
        { label: t("common.active"), value: "active" },
        { label: t("common.inactive"), value: "inactive" },
        { label: t("employees.status.suspended"), value: "suspended" },
    ];

    const employmentTypeFilterOptions = Object.entries(employmentLabels).map(
        ([value, label]) => ({ value, label }),
    );

    const { data: genderOptions } = useFormOptionsByGroup("gender");
    const genderFilterOptions = (genderOptions ?? []).map((option) => ({
        value: option.value,
        label: option.label,
    }));

    const { data: exportFields, isLoading: exportFieldsLoading } = useQuery({
        queryKey: ["employee-export-fields"],
        queryFn: async () => {
            const { data } = await fetchEmployeeExportFields();
            return data.data;
        },
        enabled: isExportOpen,
        staleTime: 5 * 60 * 1000,
    });

    const activeStatusLabel =
        statusFilterOptions.find((o) => o.value === activeStatus)?.label;
    const activeStatusNotLabel = statusFilterOptions.find(
        (o) => o.value === activeStatusNot,
    )?.label;
    const exportFilterSummary = [
        url.globalFilter ? t("employees.list.filterSearch", { value: url.globalFilter }) : null,
        activeStatusLabel ? t("employees.list.filterStatus", { value: activeStatusLabel }) : null,
        activeStatusNotLabel ? t("employees.list.filterStatusNot", { value: activeStatusNotLabel }) : null,
    ].filter((f): f is string => f !== null);

    const { data, isLoading, isError, isFetching } = useQuery({
        queryKey: employeeKeys.list({
            page: url.pagination.pageIndex + 1,
            per_page: url.pagination.pageSize,
            sort: url.activeSort?.id,
            order: url.activeSort?.desc ? "desc" : "asc",
            filter: url.globalFilter,
            status: activeStatus,
            status_not: activeStatusNot,
            employment_type: activeEmploymentType,
            gender: activeGender,
            hire_date_from: activeHireDateFrom,
            hire_date_to: activeHireDateTo,
        }),
        queryFn: async () => {
            const { data: response } = await fetchEmployees({
                page: url.pagination.pageIndex + 1,
                per_page: url.pagination.pageSize,
                sort: url.activeSort?.id,
                order: url.activeSort?.desc ? "desc" : "asc",
                filter: url.globalFilter || undefined,
                status: activeStatus || undefined,
                status_not: activeStatusNot || undefined,
                employment_type: activeEmploymentType || undefined,
                gender: activeGender || undefined,
                hire_date_from: activeHireDateFrom || undefined,
                hire_date_to: activeHireDateTo || undefined,
            });
            return response;
        },
    });

    const tableData = data?.data ?? [];
    const meta = data?.meta;

    const table = useDataTable({
        columns: employeeColumns,
        data: tableData,
        meta,
        url,
    });

    useEffect(() => {
        if (!isLoading && meta) {
            ensurePageInRange(table.getPageCount());
        }
    }, [table, ensurePageInRange, isLoading, meta]);

    const handleExport = async ({
        fields,
        format,
        presentation,
    }: {
        fields: string[];
        format: ExportFormat;
        presentation: import("@/features/employees/api").EmployeeExportPresentation;
    }) => {
        const response = await exportEmployees({
            fields,
            format,
            status: activeStatus,
            status_not: activeStatusNot || undefined,
            presentation,
        });

        saveBlobResponse(
            response,
            `employees-${exportDateStamp()}.${format}`,
            EXPORT_MIME_TYPES[format],
        );
    };

    return (
        <>
            <DataTablePage
                table={table}
                meta={meta}
                isLoading={isLoading}
                isError={isError}
                title={t("employees.list.title")}
                totalLabel={t("employees.list.unit")}
                icon={IconUsers}
                header={
                    <ListPageHeader
                        title={t("employees.list.heading")}
                        description={t("employees.list.headingDescription")}
                        actions={[
                            {
                                label: t("employees.list.newEmployee"),
                                icon: <IconPlus className="size-4" />,
                                href: "/employees/create",
                                permission: PERMISSIONS.EMPLOYEE_CREATE,
                            },
                        ]}
                    />
                }
                searchPlaceholder={t("employees.list.searchPlaceholder")}
                globalFilter={url.globalFilter}
                onGlobalFilterChange={url.onGlobalFilterChange}
                columnFilters={url.columnFilters}
                onColumnFiltersChange={url.onColumnFiltersChange}
                filterFields={[
                    {
                        id: "employment_status",
                        label: t("employees.fields.employmentStatus"),
                        type: "select",
                        options: statusFilterOptions,
                        negatable: true,
                    },
                    {
                        id: "employment_type",
                        label: t("employees.fields.employmentType"),
                        type: "select",
                        options: employmentTypeFilterOptions,
                    },
                    {
                        id: "gender",
                        label: t("employees.fields.gender"),
                        type: "select",
                        options: genderFilterOptions,
                    },
                    {
                        id: "hire_date_from",
                        label: t("employees.list.hireFrom"),
                        type: "date",
                    },
                    {
                        id: "hire_date_to",
                        label: t("employees.list.hireTo"),
                        type: "date",
                    },
                ]}
                actions={[
                    {
                        id: "export",
                        label: t("employees.list.export"),
                        icon: IconDownload,
                        onClick: () => setIsExportOpen(true),
                        permission: PERMISSIONS.EMPLOYEE_EXPORT,
                    },
                    {
                        id: "refresh",
                        label: t("employees.list.refresh"),
                        icon: IconRefresh,
                        onClick: () =>
                            queryClient.invalidateQueries({
                                queryKey: employeeKeys.all,
                            }),
                        disabled: isFetching,
                    },
                ]}
                emptyAction={
                    <Button
                        variant="link"
                        className="mt-2"
                        nativeButton={false}
                        render={<Link to="/employees/create" />}
                    >
                        {t("employees.list.emptyAction")}
                    </Button>
                }
                onRetry={() =>
                    queryClient.invalidateQueries({
                        queryKey: employeeKeys.all,
                    })
                }
                colSpan={employeeColumns.length}
                views={TABLE_AND_CARD_VIEWS}
                view={listView.view}
                onViewChange={listView.setView}
                renderView={(mode) =>
                    mode === "card" ? (
                        <RecordCardGrid>
                            {tableData.map((employee) => (
                                <RecordCard
                                    key={employee.id}
                                    title={`${employee.first_name} ${employee.last_name}`}
                                    subtitle={
                                        employee.employment_type
                                            ? employmentLabels[
                                                  employee.employment_type
                                              ]
                                            : undefined
                                    }
                                    icon={IconUsers}
                                    link={{
                                        to: "/employees/$id",
                                        params: { id: String(employee.id) },
                                    }}
                                    actions={[
                                        {
                                            icon: <IconEye className="size-4" />,
                                            label: t("employees.list.view"),
                                            href: `/employees/${employee.id}`,
                                        },
                                        {
                                            icon: (
                                                <IconPencil className="size-4" />
                                            ),
                                            label: t("common.edit"),
                                            href: `/employees/${employee.id}/edit`,
                                            permission:
                                                PERMISSIONS.EMPLOYEE_UPDATE,
                                        },
                                    ]}
                                    badges={
                                        employee.employment_status
                                            ? [
                                                  {
                                                      label:
                                                          statusLabels[
                                                              employee
                                                                  .employment_status
                                                          ] ??
                                                          employee.employment_status,
                                                      tone: statusVariants[
                                                          employee
                                                              .employment_status
                                                      ],
                                                  },
                                              ]
                                            : undefined
                                    }
                                    items={[
                                        {
                                            icon: IconBriefcase,
                                            label: employee.personnel_code,
                                        },
                                        {
                                            icon: IconCalendarEvent,
                                            label: toPersianDate(
                                                employee.hire_date,
                                            ),
                                        },
                                    ]}
                                />
                            ))}
                        </RecordCardGrid>
                    ) : null
                }
            />

            <ExportDialog
                open={isExportOpen}
                onOpenChange={setIsExportOpen}
                title={t("employees.list.exportTitle")}
                description={t("employees.list.exportDescription")}
                fields={exportFields ?? []}
                fieldsLoading={exportFieldsLoading}
                formats={[
                    { value: "xlsx", label: t("employees.list.exportXlsx") },
                    { value: "csv", label: t("export.formatCsv") },
                    { value: "pdf", label: t("employees.list.exportPdf") },
                    { value: "docx", label: t("employees.list.exportDocx") },
                ]}
                activeFilters={exportFilterSummary}
                showPresentation
                showDetailSheets
                onExport={handleExport}
                onTemplate={downloadEmployeeExportTemplate}
                successMessage={t("employees.list.exportSuccess")}
            />
        </>
    );
}
