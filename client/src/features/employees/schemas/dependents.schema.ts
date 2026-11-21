import { z } from "zod";

import { isValidIdNumber } from "@/lib/field-rules";
import { t } from "@/lib/i18n";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const dependentRowSchema = z.object({
    relationship_type: z.string().or(z.literal("")).default(""),
    custom_relationship: z.string().max(100).or(z.literal("")).default(""),
    first_name: z.string().max(100).or(z.literal("")).default(""),
    last_name: z.string().max(100).or(z.literal("")).default(""),
    id_number: z.string().max(10).or(z.literal("")).default(""),
    gender: z.string().or(z.literal("")).default(""),
    birth_date: z
        .string()
        .regex(dateRegex, t("employees.validation.invalidDate"))
        .or(z.literal(""))
        .default(""),
    marriage_date: z
        .string()
        .regex(dateRegex, t("employees.validation.invalidDate"))
        .or(z.literal(""))
        .default(""),
});

export const dependentsFieldSchema = z.object({
    dependents: z.array(dependentRowSchema).default([]),
});

export type DependentRow = z.infer<typeof dependentRowSchema>;

/**
 * Submit-time refinement: the section is optional as a whole, but every
 * existing row must be fully filled (mirrors the backend completion rules —
 * required_with:dependents).
 */
export const dependentsSubmitSchema = dependentsFieldSchema.superRefine(
    (value, ctx) => {
        const today = new Date().toISOString().slice(0, 10);

        value.dependents.forEach((row, index) => {
            const require = (field: keyof typeof row, message: string) => {
                if (!row[field]) {
                    ctx.addIssue({
                        code: "custom",
                        path: ["dependents", index, field],
                        message,
                    });
                }
            };

            require("relationship_type", t("employees.validation.relationshipTypeRequired"));
            require("first_name", t("employees.validation.dependentFirstNameRequired"));
            require("last_name", t("employees.validation.dependentLastNameRequired"));
            require("id_number", t("employees.validation.dependentIdRequired"));
            require("gender", t("employees.validation.dependentGenderRequired"));
            require("birth_date", t("employees.validation.dependentBirthDateRequired"));

            if (
                row.relationship_type === "spouse" &&
                !row.marriage_date
            ) {
                ctx.addIssue({
                    code: "custom",
                    path: ["dependents", index, "marriage_date"],
                    message: t("employees.validation.marriageRequiredForSpouse"),
                });
            }

            if (
                row.relationship_type === "other" &&
                !row.custom_relationship
            ) {
                ctx.addIssue({
                    code: "custom",
                    path: ["dependents", index, "custom_relationship"],
                    message: t("employees.validation.relationshipRequiredForOther"),
                });
            }

            if (row.id_number && !/^\d{10}$/.test(row.id_number)) {
                ctx.addIssue({
                    code: "custom",
                    path: ["dependents", index, "id_number"],
                    message: t("employees.validation.nationalIdDigits"),
                });
            } else if (row.id_number && !isValidIdNumber(row.id_number)) {
                ctx.addIssue({
                    code: "custom",
                    path: ["dependents", index, "id_number"],
                    message: t("employees.validation.nationalIdInvalid"),
                });
            }

            if (row.birth_date && row.birth_date > today) {
                ctx.addIssue({
                    code: "custom",
                    path: ["dependents", index, "birth_date"],
                    message: t("employees.validation.birthDateFuture"),
                });
            }
        });
    },
);

export type DependentsFormData = z.infer<typeof dependentsFieldSchema>;

/** Default (draft) values for the dependents section. */
export function defaultDependents() {
    return {
        dependents: [] as Record<string, unknown>[],
    };
}

/**
 * Build the dependents section payload from the full form values. The section
 * passes through as-is (no real columns).
 */
export function toDependentsPayload(values: {
    dependents?: unknown;
}): Record<string, unknown> {
    return (values.dependents as Record<string, unknown> | undefined) ?? {};
}
