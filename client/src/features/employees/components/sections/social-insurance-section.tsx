import { useSelector } from "@tanstack/react-form";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormDatePicker, FormCountField, FormRadioGroup, FormSelectField, FormTextField, FormTextarea } from "@/components/forms/form-fields";
import { FormOptionSelectField } from "@/components/forms/form-option-fields";
import { FormRepeater } from "@/components/forms/form-repeater";
import type { TableColumn } from "@/components/forms/form-repeater";
import { FileUploadField } from "@/components/documents";
import {
    JALALI_MONTH_OPTIONS,
    YES_NO_OPTIONS,
    parseBoolean,
} from "@/components/person-forms/constants";
import { zodFieldValidators } from "@/lib/validation-helpers";
import { t } from "@/lib/i18n";
import { socialInsuranceFieldSchema } from "@/features/employees/schemas/social-insurance.schema";
import type { EmployeeFormApi } from "@/features/employees/types";
import { useEffect } from "react";
import { toPersianDateRange } from "@/lib/date-format";

type SectionProps = {
    form: EmployeeFormApi;
    uuid: string;
};

const HISTORY_COLUMNS: TableColumn[] = [
    { key: "workshop_name", label: t("employees.fields.workshopName") },
    { key: "job_title", label: t("employees.fields.jobTitle") },
    { key: "start_date", label: t("employees.fields.fromDate"), type: "date" },
    { key: "end_date", label: t("employees.fields.toDate"), type: "date" },
];

const JOB_TITLE_COLUMNS: TableColumn[] = [
    { key: "insurance_number", label: t("employees.fields.insuranceNumber") },
    { key: "job_title", label: t("employees.fields.jobTitle") },
    { key: "start_date", label: t("employees.fields.fromDate"), type: "date" },
];

const MONTHLY_BREAKDOWN_COLUMNS: TableColumn[] = [
    { key: "month", label: t("employees.fields.month") },
    { key: "days", label: t("employees.fields.days") },
    { key: "wage", label: t("employees.fields.wage") },
];

/** Card title for a job-title row: «عنوان شغلی — از تاریخ». */
function jobTitleRowTitle(item: Record<string, unknown>): string {
    const title = String(item.job_title ?? "").trim();
    const start = toPersianDateRange(
        item.start_date as string | undefined,
        null,
        "",
    );

    if (title && start) {
        return `${title} — ${start}`;
    }
    if (title) {
        return title;
    }
    if (start) {
        return start;
    }
    return t("employees.socialInsurance.jobTitleFallback");
}

export function SocialInsuranceSection({ form, uuid }: SectionProps) {
    const hasHistory = useSelector(
        form.store,
        (state) =>
            state.values.social_insurance?.has_insurance_history === true,
    );

    useEffect(() => {
        if (!hasHistory) {
            const social = form.state.values.social_insurance;
            const current = social?.histories;
            if (current && current.length > 0) {
                form.setFieldValue("social_insurance.histories", [], {
                    dontUpdateMeta: true,
                });
            }
            const jobTitles = social?.job_titles;
            if (jobTitles && jobTitles.length > 0) {
                form.setFieldValue("social_insurance.job_titles", [], {
                    dontUpdateMeta: true,
                });
            }
        }
    }, [hasHistory, form]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("employees.sections.socialInsurance")}</CardTitle>
            </CardHeader>

            <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <form.Field
                        name="social_insurance.social_insurance_number"
                        validators={zodFieldValidators(
                            socialInsuranceFieldSchema.shape
                                .social_insurance_number,
                        )}
                    >
                        {(field) => (
                            <FormTextField
                                field={field}
                                label={t("employees.fields.insuranceNumber")}
                                dir="ltr"
                            />
                        )}
                    </form.Field>

                    <form.Field name="social_insurance.insurance_status">
                        {(field) => (
                            <FormOptionSelectField
                                field={field}
                                label={t("employees.socialInsurance.insuranceStatus")}
                                group="insurance_type"
                                placeholder={t("common.selectPlaceholder")}
                            />
                        )}
                    </form.Field>

                    <form.Field
                        name="social_insurance.insurance_start_date"
                        validators={zodFieldValidators(
                            socialInsuranceFieldSchema.shape
                                .insurance_start_date,
                        )}
                    >
                        {(field) => (
                            <FormDatePicker
                                field={field}
                                label={t("employees.socialInsurance.startDate")}
                            />
                        )}
                    </form.Field>

                    <form.Field
                        name="social_insurance.branch_name"
                        validators={zodFieldValidators(
                            socialInsuranceFieldSchema.shape.branch_name,
                        )}
                    >
                        {(field) => (
                            <FormTextField
                                field={field}
                                label={t("employees.socialInsurance.branch")}
                            />
                        )}
                    </form.Field>

                    <form.Field
                        name="social_insurance.days_count"
                        validators={zodFieldValidators(
                            socialInsuranceFieldSchema.shape.days_count,
                        )}
                    >
                        {(field) => (
                            <FormCountField
                                field={field}
                                label={t("employees.socialInsurance.daysCount")}
                            />
                        )}
                    </form.Field>

                    <form.Field name="social_insurance.has_insurance_history">
                        {(field) => (
                            <FormRadioGroup
                                field={field}
                                label={t("employees.socialInsurance.historyQuestion")}
                                options={YES_NO_OPTIONS}
                                parseValue={parseBoolean}
                            />
                        )}
                    </form.Field>
                </div>

                {hasHistory && (
                    <form.Field name="social_insurance.histories">
                        {(field) => (
                            <FormRepeater
                                defaultMode="table"
                                field={field}
                                label={t("employees.socialInsurance.histories")}
                                columns={HISTORY_COLUMNS}
                                emptyMessage={t("employees.socialInsurance.historiesEmpty")}
                                getSummary={(item) => ({
                                    workshop_name: item.workshop_name,
                                    job_title: item.job_title,
                                    start_date: item.start_date,
                                    end_date: item.end_date,
                                })}
                                renderItem={(index) => (
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <form.Field
                                                name={`social_insurance.histories.${index}.workshop_name`}
                                            >
                                                {(f) => (
                                                    <FormTextField
                                                        field={f}
                                                        label={t("employees.fields.workshopName")}
                                                    />
                                                )}
                                            </form.Field>

                                            <form.Field
                                                name={`social_insurance.histories.${index}.workshop_code`}
                                            >
                                                {(f) => (
                                                    <FormTextField
                                                        field={f}
                                                        label={t("employees.fields.workshopCode")}
                                                        dir="ltr"
                                                    />
                                                )}
                                            </form.Field>

                                            <form.Field
                                                name={`social_insurance.histories.${index}.job_title`}
                                            >
                                                {(f) => (
                                                    <FormTextField
                                                        field={f}
                                                        label={t("employees.fields.jobTitle")}
                                                    />
                                                )}
                                            </form.Field>

                                            <form.Field
                                                name={`social_insurance.histories.${index}.start_date`}
                                            >
                                                {(f) => (
                                                    <FormDatePicker
                                                        field={f}
                                                        label={t("employees.fields.fromDate")}
                                                    />
                                                )}
                                            </form.Field>

                                            <form.Field
                                                name={`social_insurance.histories.${index}.end_date`}
                                            >
                                                {(f) => (
                                                    <FormDatePicker
                                                        field={f}
                                                        label={t("employees.fields.toDate")}
                                                    />
                                                )}
                                            </form.Field>

                                            <div className="md:col-span-2">
                                                <form.Field
                                                    name={`social_insurance.histories.${index}.description`}
                                                >
                                                    {(f) => (
                                                        <FormTextarea
                                                            field={f}
                                                            label={t("employees.fields.description")}
                                                        />
                                                    )}
                                                </form.Field>
                                            </div>
                                        </div>

                                        <form.Field
                                            name={`social_insurance.histories.${index}.monthly_breakdown`}
                                        >
                                            {(breakdownField) => (
                                                <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
                                                    <p className="text-sm font-medium text-muted-foreground">
                                                        {t("employees.socialInsurance.monthlyBreakdownOfRow")}
                                                    </p>
                                                    <FormRepeater
                                                        defaultMode="table"
                                                        field={breakdownField}
                                                        label={t("employees.socialInsurance.months")}
                                                        columns={
                                                            MONTHLY_BREAKDOWN_COLUMNS
                                                        }
                                                        emptyMessage={t("employees.socialInsurance.monthsEmpty")}
                                                        getSummary={(item) => ({
                                                            month:
                                                                JALALI_MONTH_OPTIONS.find(
                                                                    (option) =>
                                                                        option.value ===
                                                                        item.month,
                                                                )?.label ??
                                                                item.month,
                                                            days: item.days,
                                                            wage: item.wage,
                                                        })}
                                                        renderItem={(
                                                            monthIndex,
                                                        ) => (
                                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                                <form.Field
                                                                    name={`social_insurance.histories.${index}.monthly_breakdown.${monthIndex}.month`}
                                                                >
                                                                    {(f) => (
                                                                        <FormSelectField
                                                                            field={
                                                                                f
                                                                            }
                                                                            label={t("employees.fields.month")}
                                                                            options={
                                                                                JALALI_MONTH_OPTIONS
                                                                            }
                                                                            placeholder={t("common.selectPlaceholder")}
                                                                        />
                                                                    )}
                                                                </form.Field>
                                                                <form.Field
                                                                    name={`social_insurance.histories.${index}.monthly_breakdown.${monthIndex}.days`}
                                                                >
                                                                    {(f) => (
                                                                        <FormCountField
                                                                            field={
                                                                                f
                                                                            }
                                                                            label={t("employees.fields.days")}
                                                                        />
                                                                    )}
                                                                </form.Field>
                                                                <form.Field
                                                                    name={`social_insurance.histories.${index}.monthly_breakdown.${monthIndex}.wage`}
                                                                >
                                                                    {(f) => (
                                                                        <FormTextField
                                                                            field={
                                                                                f
                                                                            }
                                                                            label={t("employees.fields.wage")}
                                                                        />
                                                                    )}
                                                                </form.Field>
                                                            </div>
                                                        )}
                                                    />
                                                </div>
                                            )}
                                        </form.Field>
                                    </div>
                                )}
                            />
                        )}
                    </form.Field>
                )}

                {hasHistory && (
                    <form.Field
                        name="social_insurance.job_titles"
                        validators={zodFieldValidators(
                            socialInsuranceFieldSchema.shape.job_titles,
                        )}
                    >
                        {(field) => (
                            <FormRepeater
                                defaultMode="table"
                                field={field}
                                label={t("employees.socialInsurance.jobTitles")}
                                columns={JOB_TITLE_COLUMNS}
                                emptyMessage={t("employees.socialInsurance.jobTitlesEmpty")}
                                getSummary={(item) => ({
                                    insurance_number: item.insurance_number,
                                    job_title: item.job_title,
                                    start_date: item.start_date,
                                })}
                                renderHeader={(item) => (
                                    <span className="font-medium">
                                        {jobTitleRowTitle(item)}
                                    </span>
                                )}
                                renderItem={(index) => (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <form.Field
                                            name={`social_insurance.job_titles.${index}.insurance_number`}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("employees.fields.insuranceNumber")}
                                                    dir="ltr"
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`social_insurance.job_titles.${index}.start_date`}
                                        >
                                            {(f) => (
                                                <FormDatePicker
                                                    field={f}
                                                    label={t("employees.fields.fromDate")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`social_insurance.job_titles.${index}.job_title`}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("employees.fields.jobTitle")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`social_insurance.job_titles.${index}.workshop_code`}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("employees.fields.workshopCode")}
                                                    dir="ltr"
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`social_insurance.job_titles.${index}.workshop_name`}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("employees.fields.workshopNameFull")}
                                                />
                                            )}
                                        </form.Field>
                                    </div>
                                )}
                            />
                        )}
                    </form.Field>
                )}

                <FileUploadField
                    uuid={uuid}
                    entity="employees"
                    categorySlug="insurance-history"
                    label={t("employees.socialInsurance.docLabel")}
                    maxFiles={1}
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    description={t("employees.socialInsurance.docDescription")}
                />
            </CardContent>
        </Card>
    );
}
