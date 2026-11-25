import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DocumentFileItem } from "@/components/documents";
import { SectionRow } from "@/components/shared/section-row";
import { SectionRepeaterTable } from "@/components/shared/section-repeater-table";
import { useOptionLabelResolver } from "@/components/section-views/use-option-label";
import { useEmployeeDocuments } from "@/features/employees/hooks/use-employee-documents";
import { toPersianDate } from "@/lib/date-format";
import { t } from "@/lib/i18n";
import type { Employee } from "@/features/employees/types";
import {
    JALALI_MONTH_OPTIONS,
} from "@/components/person-forms/constants";
import {
    DOC_CATEGORY_SLUGS,
} from "@/components/documents/constants";

type SocialInsuranceHistory = {
    workshop_name?: string;
    workshop_code?: string;
    job_title?: string;
    start_date?: string;
    end_date?: string;
    description?: string;
    monthly_breakdown?: MonthlyBreakdownRow[];
};

type MonthlyBreakdownRow = {
    month?: string;
    days?: number | string;
    wage?: string;
};

type JobTitleRow = {
    insurance_number?: string;
    start_date?: string;
    job_title?: string;
    workshop_code?: string;
    workshop_name?: string;
};

type SocialInsuranceData = {
    social_insurance_number?: string;
    insurance_status?: string;
    insurance_start_date?: string;
    has_insurance_history?: boolean;
    branch_name?: string;
    days_count?: number | string;
    job_titles?: JobTitleRow[];
    histories?: SocialInsuranceHistory[];
};

type SocialInsuranceViewProps = {
    employee: Employee;
    data?: Record<string, unknown>;
    title?: string;
    action?: ReactNode;
    extra?: ReactNode;
};

/** Display label for a stored Jalali month value (falls back to the raw value). */
function monthLabel(value: unknown): string {
    if (typeof value !== "string" || value === "") return "-";
    return (
        JALALI_MONTH_OPTIONS.find((option) => option.value === value)?.label ??
        value
    );
}

/** Expanded row: this history's monthly breakdown + description. */
const renderHistoryDetail = (item: Record<string, unknown>) => {
    const breakdown = Array.isArray(item.monthly_breakdown)
        ? item.monthly_breakdown
        : [];

    return (
        <div className="space-y-4 p-4">
            {typeof item.description === "string" &&
                item.description !== "" && (
                    <SectionRow
                        variant="between"
                        label={t("employees.fields.description")}
                        value={item.description}
                    />
                )}

            <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                    {t("employees.socialInsurance.monthlyBreakdown")}
                </p>
                <SectionRepeaterTable
                    items={breakdown}
                    emptyLabel={t("employees.socialInsurance.monthsEmptyView")}
                    columns={[
                        {
                            label: t("employees.fields.month"),
                            render: (row) => monthLabel(row.month),
                        },
                        {
                            label: t("employees.fields.days"),
                            render: (row) =>
                                row.days === null || row.days === undefined
                                    ? "-"
                                    : String(row.days),
                        },
                        {
                            label: t("employees.fields.wage"),
                            render: (row) => row.wage,
                        },
                    ]}
                />
            </div>
        </div>
    );
};

export function SocialInsuranceView({
    employee,
    data,
    title = t("employees.sections.socialInsurance"),
    action,
    extra,
}: SocialInsuranceViewProps) {
    const section = (data ??
        employee.section_social_insurance ??
        {}) as SocialInsuranceData;

    const histories = Array.isArray(section.histories) ? section.histories : [];

    const hasHistory = section.has_insurance_history === true;

    const resolveInsuranceStatus = useOptionLabelResolver("insurance_type");

    const jobTitles = Array.isArray(section.job_titles)
        ? section.job_titles
        : [];

    const { getDocumentsBySlug } = useEmployeeDocuments(employee.id);

    const insuranceDocuments = [
        ...getDocumentsBySlug(DOC_CATEGORY_SLUGS.INSURANCE_HISTORY),
        ...getDocumentsBySlug(DOC_CATEGORY_SLUGS.INSURANCE_HISTORY_RIAL),
        ...getDocumentsBySlug(DOC_CATEGORY_SLUGS.INSURANCE_HISTORY_SUMMARY),
        ...getDocumentsBySlug(
            DOC_CATEGORY_SLUGS.INSURANCE_HISTORY_RIAL_SUMMARY,
        ),
        ...getDocumentsBySlug(DOC_CATEGORY_SLUGS.INSURANCE_HISTORY_OVERALL),
        ...getDocumentsBySlug(DOC_CATEGORY_SLUGS.INSURANCE_LAST_JOB_TITLES),
    ];

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{title}</CardTitle>
                {action}
            </CardHeader>

            <CardContent className="space-y-6">
                <div className="divide-y">
                    <SectionRow
                        variant="between"
                        hideEmpty
                        label={t("employees.fields.insuranceNumber")}
                        value={
                            section.social_insurance_number ??
                            employee.social_insurance_number
                        }
                    />

                    <SectionRow
                        variant="between"
                        hideEmpty
                        label={t("employees.socialInsurance.insuranceStatus")}
                        value={resolveInsuranceStatus(section.insurance_status)}
                    />

                    <SectionRow
                        variant="between"
                        hideEmpty
                        label={t("employees.socialInsurance.startDate")}
                        value={toPersianDate(section.insurance_start_date)}
                    />

                    <SectionRow
                        variant="between"
                        hideEmpty
                        label={t("employees.socialInsurance.branch")}
                        value={section.branch_name}
                    />

                    <SectionRow
                        variant="between"
                        hideEmpty
                        label={t("employees.socialInsurance.daysCount")}
                        value={
                            section.days_count === null ||
                            section.days_count === undefined ||
                            section.days_count === ""
                                ? null
                                : String(section.days_count)
                        }
                    />

                    <SectionRow
                        variant="between"
                        hideEmpty
                        label={t("employees.socialInsurance.historyLabel")}
                        value={hasHistory ? t("employees.socialInsurance.hasHistory") : t("employees.socialInsurance.noHistory")}
                    />
                </div>

                {hasHistory && histories.length > 0 && (
                    <div className="space-y-3">
                        <h3 className="text-sm font-medium">{t("employees.socialInsurance.histories")}</h3>

                        <SectionRepeaterTable
                            items={histories}
                            emptyLabel={t("employees.socialInsurance.historyEmptyView")}
                            columns={[
                                {
                                    label: t("employees.fields.workshopName"),
                                    render: (i) => i.workshop_name,
                                },
                                {
                                    label: t("employees.fields.workshopCode"),
                                    render: (i) => i.workshop_code,
                                },
                                {
                                    label: t("employees.fields.jobTitle"),
                                    render: (i) => i.job_title,
                                },
                                {
                                    label: t("employees.fields.fromDate"),
                                    render: (i) =>
                                        toPersianDate(
                                            i.start_date as
                                                | string
                                                | null
                                                | undefined,
                                        ),
                                },
                                {
                                    label: t("employees.fields.toDate"),
                                    render: (i) =>
                                        i.end_date
                                            ? toPersianDate(
                                                  i.end_date as string,
                                              )
                                            : t("employees.socialInsurance.ongoing"),
                                },
                            ]}
                            renderExpandedRow={renderHistoryDetail}
                        />
                    </div>
                )}

                {hasHistory && jobTitles.length > 0 && (
                    <div className="space-y-3">
                        <h3 className="text-sm font-medium">
                            {t("employees.socialInsurance.jobTitles")}
                        </h3>
                        <SectionRepeaterTable
                            items={jobTitles}
                            emptyLabel="-"
                            columns={[
                                {
                                    label: t("employees.fields.insuranceNumber"),
                                    render: (i) => i.insurance_number,
                                },
                                {
                                    label: t("employees.fields.fromDate"),
                                    render: (i) =>
                                        i.start_date === null ||
                                        i.start_date === undefined
                                            ? "-"
                                            : toPersianDate(
                                                  i.start_date as string,
                                              ),
                                },
                                {
                                    label: t("employees.fields.jobTitle"),
                                    render: (i) => i.job_title,
                                },
                                {
                                    label: t("employees.fields.workshopCode"),
                                    render: (i) => i.workshop_code,
                                },
                                {
                                    label: t("employees.fields.workshopName"),
                                    render: (i) => i.workshop_name,
                                },
                            ]}
                        />
                    </div>
                )}

                <div className="space-y-3">
                    <h3 className="text-sm font-medium">{t("employees.socialInsurance.docLabel")}</h3>

                    {insuranceDocuments.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            {t("employees.socialInsurance.docsEmptyView")}
                        </p>
                    ) : (
                        <div className="flex flex-wrap gap-4">
                            {insuranceDocuments.map((document) => (
                                <DocumentFileItem
                                    key={document.usage_id}
                                    uuid={String(employee.id)}
                                    entity="employees"
                                    doc={document}
                                    layout="compact"
                                    thumbnailSize="size-20"
                                    actionsEnabled={false}
                                    label={document.structure_name}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </CardContent>
            {extra}
        </Card>
    );
}
