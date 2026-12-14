import { z } from "zod";

import { t } from "@/lib/i18n";
import { requiredText, text } from "@/lib/zod-primitives";
import {
    optionEnumOptional,
    type OptionSource,
} from "@/features/form-options/schema";
import {
    DISABLED_PHYSICAL_CONDITIONS,
} from "@/components/person-forms/constants";

export const referenceSchema = z.object({
    full_name: requiredText(t("cv.validation.fullNameRequired"), 100),
    relationship: requiredText(t("cv.validation.relationshipRequired"), 50),
    workplace_phone: requiredText(t("cv.validation.workplacePhoneRequired"), 15),
});

export type ReferenceFormData = z.infer<typeof referenceSchema>;

export const additionalInfoFieldSchema = z
    .object({
        hobbies: text(1000),
        references: z.array(referenceSchema).optional(),
        strengths_and_improvements: text(1000),
        physical_condition: text(50),
        disability_type: text(50),
    })
    .superRefine((data, ctx) => {
        if (
            data.physical_condition !== undefined &&
            DISABLED_PHYSICAL_CONDITIONS.has(data.physical_condition) &&
            !data.disability_type
        ) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: t("cv.validation.disabilityTypeRequired"),
                path: ["disability_type"],
            });
        }
    });

export type AdditionalInfoFormData = z.infer<typeof additionalInfoFieldSchema>;

export const fieldSchemas = {
    hobbies: text(1000, t("cv.validation.maxChars1000")),
    strengths_and_improvements: text(1000, t("cv.validation.maxChars1000")),
    references: z.array(referenceSchema).optional(),
    reference_item: referenceSchema,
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
        t("cv.validation.physicalConditionInvalid"),
    );
    const disabilityType = optionEnumOptional(
        options.disability_type,
        t("cv.validation.disabilityTypeInvalid"),
    );

    return {
        ...fieldSchemas,
        physical_condition: physicalCondition,
        disability_type: disabilityType,
    };
}
