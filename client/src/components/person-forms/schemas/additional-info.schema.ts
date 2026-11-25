import { z } from "zod";

import { requiredText, text } from "@/lib/zod-primitives";
import {
    optionEnumOptional,
    type OptionSource,
} from "@/features/form-options/schema";
import {
    DISABLED_PHYSICAL_CONDITIONS,
} from "@/components/person-forms/constants";
import { t } from "@/lib/i18n";

export const referenceSchema = z.object({
    full_name: requiredText(t("questionnaire.validation.fullNameRequired"), 100),
    relationship: requiredText(t("questionnaire.validation.relationshipRequired"), 50),
    workplace_phone: requiredText(t("questionnaire.validation.workplacePhoneRequired"), 15),
});

export type ReferenceFormData = z.infer<typeof referenceSchema>;

export const additionalInfoFieldSchema = z
    .object({
        has_chronic_disease: z.boolean().optional(),
        chronic_disease_description: text(500),
        company_introduction_method: text(255),
        has_major_surgery: z.boolean().optional(),
        major_surgery_description: text(500),
        reason_for_joining: text(1000),
        has_disability: z.boolean().optional(),
        disability_description: text(500),
        physical_condition: text(50),
        disability_type: text(50),
        can_travel: z.boolean().optional(),
        travel_description: text(500),
        has_criminal_record: z.boolean().optional(),
        criminal_record_description: text(500),
        hobbies: text(1000),
        references: z.array(referenceSchema).optional(),
        strengths_and_improvements: text(1000),
    })
    .superRefine((data, ctx) => {
        const conditions: [boolean | undefined, string, string][] = [
            [
                data.has_chronic_disease,
                "chronic_disease_description",
                t("questionnaire.validation.chronicDiseaseDescriptionRequired"),
            ],
            [
                data.has_major_surgery,
                "major_surgery_description",
                t("questionnaire.validation.surgeryDescriptionRequired"),
            ],
            [
                data.has_disability,
                "disability_description",
                t("questionnaire.validation.disabilityDescriptionRequired"),
            ],
            [data.can_travel, "travel_description", t("questionnaire.validation.travelDescriptionRequired")],
            [
                data.has_criminal_record,
                "criminal_record_description",
                t("questionnaire.validation.criminalRecordDescriptionRequired"),
            ],
        ];

        for (const [condition, field, message] of conditions) {
            if (condition === true && !data[field as keyof typeof data]) {
                ctx.addIssue({
                    code: "custom",
                    message,
                    path: [field],
                });
            }
        }

        if (
            data.physical_condition !== undefined &&
            DISABLED_PHYSICAL_CONDITIONS.has(data.physical_condition) &&
            !data.disability_type
        ) {
            ctx.addIssue({
                code: "custom",
                message: t("questionnaire.validation.disabilityTypeRequired"),
                path: ["disability_type"],
            });
        }
    });

export type AdditionalInfoFormData = z.infer<typeof additionalInfoFieldSchema>;

/**
 * Per-field schemas for use with TanStack Form validators.
 * Descriptions stay optional here (required enforced at submit via superRefine).
 */
export const fieldSchemas = {
    references: z.array(referenceSchema).optional(),
    reference_item: referenceSchema,
    has_chronic_disease: z.boolean().optional(),
    chronic_disease_description: text(500, t("questionnaire.validation.maxChars500")),
    has_major_surgery: z.boolean().optional(),
    major_surgery_description: text(500, t("questionnaire.validation.maxChars500")),
    has_disability: z.boolean().optional(),
    disability_description: text(500, t("questionnaire.validation.maxChars500")),
    can_travel: z.boolean().optional(),
    travel_description: text(500, t("questionnaire.validation.maxChars500")),
    has_criminal_record: z.boolean().optional(),
    criminal_record_description: text(500, t("questionnaire.validation.maxChars500")),
    reason_for_joining: text(1000, t("questionnaire.validation.maxChars1000")),
    hobbies: text(1000, t("questionnaire.validation.maxChars1000")),
    strengths_and_improvements: text(1000, t("questionnaire.validation.maxChars1000")),
    company_introduction_method: text(255, t("questionnaire.validation.maxChars255")),
} as const;

export type AdditionalInfoOptions = {
    physical_condition: OptionSource[];
    disability_type: OptionSource[];
};

/**
 * Per-field schemas extended with the two form-option backed fields
 * (`physical_condition`, `disability_type`), which validate against the
 * fetched option sets just like the personal-info enums.
 */
export function buildAdditionalInfoSchemas(options: AdditionalInfoOptions) {
    const physicalCondition = optionEnumOptional(
        options.physical_condition,
        t("forms.invalidPhysicalCondition"),
    );
    const disabilityType = optionEnumOptional(
        options.disability_type,
        t("forms.invalidDisabilityType"),
    );

    return {
        ...fieldSchemas,
        physical_condition: physicalCondition,
        disability_type: disabilityType,
    };
}

/**
 * Default (draft) values for the additional info section, shared by the
 * questionnaire, CV, and employee profile forms.
 */
export function defaultAdditionalInfo() {
    return {
        has_chronic_disease: false,
        chronic_disease_description: "",
        company_introduction_method: "",
        has_major_surgery: false,
        major_surgery_description: "",
        reason_for_joining: "",
        has_disability: false,
        disability_description: "",
        physical_condition: "",
        disability_type: "",
        can_travel: false,
        travel_description: "",
        has_criminal_record: false,
        criminal_record_description: "",
        hobbies: "",
        references: [],
        strengths_and_improvements: "",
    };
}
