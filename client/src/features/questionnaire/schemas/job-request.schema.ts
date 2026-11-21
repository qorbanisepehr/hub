import { z } from "zod";

import {
    optionArrayEnum,
    optionEnum,
    type OptionSource,
} from "@/features/form-options/schema";
import { numberField, requiredText, text } from "@/lib/zod-primitives";
import { t } from "@/lib/i18n";

export type JobRequestOptions = {
    employment_type: OptionSource[];
    preferred_workplace: OptionSource[];
};

export function buildJobRequestSchemas(options: JobRequestOptions) {
    const employmentType = optionEnum(options.employment_type, t("questionnaire.validation.employmentTypeRequired"));
    const preferredWorkplace = optionArrayEnum(options.preferred_workplace);

    const jobRequestFieldSchema = z.object({
        employment_type: employmentType,
        expected_monthly_salary: numberField(0, t("questionnaire.validation.salaryNegative")),
        minimum_hours_per_month: numberField(0, t("questionnaire.validation.hoursNegative")),
        expected_hourly_salary: numberField(0, t("questionnaire.validation.hourlySalaryNegative")),
        submitted_resume_before: z.boolean().optional(),
        interviewed_before: z.boolean().optional(),
        other_information: text(2000),
        accept_information: z.literal(true, { message: t("questionnaire.validation.mustAccept") }),
        preferred_workplace: preferredWorkplace,
        job_priority_1: requiredText(t("questionnaire.validation.required"), 100),
        job_priority_2: text(100),
        currently_employed: z.boolean().optional(),
        available_start_date: requiredText(t("questionnaire.validation.required")),
    });

    /**
     * Per-field schemas for use with TanStack Form validators.
     */
    const fieldSchemas = {
        employment_type: employmentType,
        accept_information: z.literal(true, { message: t("questionnaire.validation.acceptRequired") }),
        job_priority_1: requiredText(t("questionnaire.validation.jobPriorityRequired"), 100),
        available_start_date: requiredText(t("questionnaire.validation.workStartRequired")),
        expected_monthly_salary: numberField(0, t("questionnaire.validation.salaryNegative")),
        minimum_hours_per_month: numberField(0, t("questionnaire.validation.hoursNegative")),
        expected_hourly_salary: numberField(0, t("questionnaire.validation.hourlySalaryNegative")),
        preferred_workplace: preferredWorkplace,
        job_priority_2: text(100, t("questionnaire.validation.maxChars100")),
        other_information: text(2000, t("questionnaire.validation.maxChars2000")),
        submitted_resume_before: z.boolean().optional(),
        interviewed_before: z.boolean().optional(),
        currently_employed: z.boolean().optional(),
    } as const;

    return { jobRequestFieldSchema, fieldSchemas };
}

export type JobRequestSchemas = ReturnType<typeof buildJobRequestSchemas>;

export type JobRequestFormData = z.infer<
    ReturnType<typeof buildJobRequestSchemas>["jobRequestFieldSchema"]
>;

/**
 * Default (draft) values for the job request section. The accept checkbox
 * starts unchecked and is only required at submit time.
 */
export function defaultJobRequest() {
    return {
        employment_type: "",
        expected_monthly_salary: null,
        minimum_hours_per_month: null,
        expected_hourly_salary: null,
        submitted_resume_before: false,
        interviewed_before: false,
        other_information: "",
        accept_information: false,
        preferred_workplace: [],
        job_priority_1: "",
        job_priority_2: "",
        currently_employed: false,
        available_start_date: "",
    };
}
