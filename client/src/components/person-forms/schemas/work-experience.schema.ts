import { z } from "zod";

import { numberField, requiredText, text } from "@/lib/zod-primitives";
import { t } from "@/lib/i18n";

export const workExperienceRecordSchema = z
    .object({
        company: requiredText(t("questionnaire.validation.companyRequired"), 100),
        location: text(100, t("questionnaire.validation.maxChars100")),
        industry: text(100, t("questionnaire.validation.maxChars100")),
        position: requiredText(t("questionnaire.validation.positionRequired"), 100),
        from: requiredText(t("questionnaire.validation.startDateRequired")),
        to: requiredText(t("questionnaire.validation.endDateRequired")),
        contract_type: text(50, t("questionnaire.validation.maxChars50")),
        phone: text(15, t("questionnaire.validation.maxChars15")),
        manager_name: text(100, t("questionnaire.validation.maxChars100")),
        last_salary: numberField(0, t("questionnaire.validation.salaryNegative")),
        leave_reason: text(255, t("questionnaire.validation.maxChars255")),
    })
    .superRefine((data, ctx) => {
        if (data.from && data.to && data.to < data.from) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: t("questionnaire.validation.endBeforeStart"),
                path: ["to"],
            });
        }
    });

export type WorkExperienceRecordFormData = z.infer<typeof workExperienceRecordSchema>;

export const workExperienceFieldSchema = z.object({
    work_experiences: z.array(workExperienceRecordSchema).optional(),
    achievements: text(2000),
    allow_contact_previous_managers: z.boolean().optional(),
    contact_restriction_description: text(500),
});

export type WorkExperienceFormData = z.infer<typeof workExperienceFieldSchema>;

/**
 * Per-field schemas for use with TanStack Form validators.
 */
export const fieldSchemas = {
    work_experiences: z.array(workExperienceRecordSchema).optional(),
    work_experiences_item: workExperienceRecordSchema,
    company: requiredText(t("questionnaire.validation.companyRequired"), 100),
    position: requiredText(t("questionnaire.validation.positionRequired"), 100),
    from: requiredText(t("questionnaire.validation.startDateRequired")),
    to: requiredText(t("questionnaire.validation.endDateRequired")),
    location: text(100, t("questionnaire.validation.maxChars100")),
    industry: text(100, t("questionnaire.validation.maxChars100")),
    contract_type: text(50, t("questionnaire.validation.maxChars50")),
    phone: text(15, t("questionnaire.validation.maxChars15")),
    manager_name: text(100, t("questionnaire.validation.maxChars100")),
    last_salary: numberField(0, t("questionnaire.validation.salaryNegative")),
    leave_reason: text(255, t("questionnaire.validation.maxChars255")),
    achievements: text(2000, t("questionnaire.validation.maxChars2000")),
    allow_contact_previous_managers: z.boolean().optional(),
    contact_restriction_description: text(500, t("questionnaire.validation.maxChars500")),
} as const;

/**
 * Default (draft) values for the work experience section, shared by the
 * questionnaire, CV, and employee profile forms.
 */
export function defaultWorkExperience() {
    return {
        work_experiences: [],
        achievements: "",
        allow_contact_previous_managers: false,
        contact_restriction_description: "",
    };
}
