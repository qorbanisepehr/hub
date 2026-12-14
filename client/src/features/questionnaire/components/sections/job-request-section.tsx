import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import {
    FormTextField,
    FormCountField,
    FormNumberField,
    FormTextarea,
    FormRadioGroup,
    FormDatePicker,
} from "@/components/forms";
import {
    FormOptionCheckboxGroup,
    FormOptionRadioGroup,
} from "@/components/forms";
import {
    YES_NO_OPTIONS,
    CURRENTLY_EMPLOYED_OPTIONS,
    parseBoolean,
} from "@/components/person-forms/constants";
import { useFormOptionsByGroup } from "@/features/form-options/hooks/use-form-options";
import { buildJobRequestSchemas } from "@/features/questionnaire/schemas/job-request.schema";
import { zodFieldValidators } from "@/lib/validation-helpers";
import type {
    QuestionnaireFormApi,
} from "@/features/questionnaire/types";
import { t } from "@/lib/i18n";

type SectionProps = {
    form: QuestionnaireFormApi;
};

export function JobRequestSection({ form }: SectionProps) {
    const { data: employmentTypeOptions } = useFormOptionsByGroup("employment_type");
    const { data: preferredWorkplaceOptions } = useFormOptionsByGroup("preferred_workplace");

    const optionsLoaded =
        employmentTypeOptions !== undefined && preferredWorkplaceOptions !== undefined;

    const schemas = useMemo(() => {
        if (!optionsLoaded) return undefined;
        return buildJobRequestSchemas({
            employment_type: employmentTypeOptions,
            preferred_workplace: preferredWorkplaceOptions,
        });
    }, [optionsLoaded, employmentTypeOptions, preferredWorkplaceOptions]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("questionnaire.steps.jobRequest")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <form.Field
                    name="job_request.employment_type"
                    validators={
                        schemas
                            ? zodFieldValidators(schemas.fieldSchemas.employment_type)
                            : undefined
                    }
                >
                    {(field) => (
                        <FormOptionRadioGroup
                            field={field}
                            label={t("questionnaire.fields.employmentKind")}
                            group="employment_type"
                        />
                    )}
                </form.Field>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <form.Field name="job_request.expected_monthly_salary">
                        {(field) => <FormNumberField field={field} label={t("questionnaire.fields.expectedMonthlySalary")} />}
                    </form.Field>
                    <form.Field name="job_request.minimum_hours_per_month">
                        {(field) => (
                            <FormCountField field={field} label={t("questionnaire.fields.minimumHoursPerMonth")} />
                        )}
                    </form.Field>
                    <form.Field name="job_request.expected_hourly_salary">
                        {(field) => <FormNumberField field={field} label={t("questionnaire.fields.expectedHourlySalary")} />}
                    </form.Field>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <form.Field name="job_request.submitted_resume_before">
                        {(field) => (
                            <FormRadioGroup
                                field={field}
                                label={t("questionnaire.jobRequest.submittedResumeBefore")}
                                options={YES_NO_OPTIONS}
                                parseValue={parseBoolean}
                            />
                        )}
                    </form.Field>
                    <form.Field name="job_request.interviewed_before">
                        {(field) => (
                            <FormRadioGroup
                                field={field}
                                label={t("questionnaire.jobRequest.interviewedBefore")}
                                options={YES_NO_OPTIONS}
                                parseValue={parseBoolean}
                            />
                        )}
                    </form.Field>
                </div>

                <form.Field name="job_request.other_information">
                    {(field) => <FormTextarea field={field} label={t("questionnaire.fields.otherInformation")} />}
                </form.Field>

                <form.Field
                    name="job_request.accept_information"
                    validators={
                        schemas
                            ? zodFieldValidators(schemas.fieldSchemas.accept_information)
                            : undefined
                    }
                >
                    {(field) => (
                        <Field>
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id={field.name}
                                    checked={!!field.state.value}
                                    onCheckedChange={(checked) => field.handleChange(!!checked)}
                                />
                                <FieldLabel htmlFor={field.name}>
                                    {t("questionnaire.jobRequest.acceptInformation")}
                                </FieldLabel>
                            </div>
                        </Field>
                    )}
                </form.Field>

                <form.Field name="job_request.preferred_workplace">
                    {(field) => (
                        <FormOptionCheckboxGroup
                            field={field}
                            label={t("questionnaire.fields.preferredWorkplace")}
                            group="preferred_workplace"
                        />
                    )}
                </form.Field>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <form.Field
                        name="job_request.job_priority_1"
                        validators={
                            schemas
                                ? zodFieldValidators(schemas.fieldSchemas.job_priority_1)
                                : undefined
                        }
                    >
                        {(field) => <FormTextField field={field} label={t("questionnaire.fields.jobPriority1")} />}
                    </form.Field>
                    <form.Field name="job_request.job_priority_2">
                        {(field) => <FormTextField field={field} label={t("questionnaire.fields.jobPriority2")} />}
                    </form.Field>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <form.Field name="job_request.currently_employed">
                        {(field) => (
                            <FormRadioGroup
                                field={field}
                                label={t("questionnaire.jobRequest.currentlyEmployed")}
                                options={CURRENTLY_EMPLOYED_OPTIONS}
                                parseValue={parseBoolean}
                            />
                        )}
                    </form.Field>
                    <form.Field
                        name="job_request.available_start_date"
                        validators={
                            schemas
                                ? zodFieldValidators(schemas.fieldSchemas.available_start_date)
                                : undefined
                        }
                    >
                        {(field) => <FormDatePicker field={field} label={t("questionnaire.fields.availableStartDate")} />}
                    </form.Field>
                </div>
            </CardContent>
        </Card>
    );
}
