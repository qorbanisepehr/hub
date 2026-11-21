import { z } from "zod";

import { numberField, requiredText, text } from "@/lib/zod-primitives";
import { t } from "@/lib/i18n";

export const languageSkillSchema = z.object({
    language: requiredText(t("questionnaire.validation.languageRequired"), 50),
    reading: numberField(0, t("questionnaire.validation.readingRequired"), 100),
    writing: numberField(0, t("questionnaire.validation.writingRequired"), 100),
    speaking: numberField(0, t("questionnaire.validation.speakingRequired"), 100),
    comprehension: numberField(0, t("questionnaire.validation.comprehensionRequired"), 100),
});

export type LanguageSkillFormData = z.infer<typeof languageSkillSchema>;

export const softwareSkillSchema = z.object({
    name: requiredText(t("questionnaire.validation.softwareNameRequired"), 100),
    level: numberField(1, t("questionnaire.validation.skillLevelRequired"), 4),
});

export type SoftwareSkillFormData = z.infer<typeof softwareSkillSchema>;

export const certificateSchema = z.object({
    title: requiredText(t("questionnaire.validation.certificateTitleRequired"), 100),
    expire_at: text(),
});

export type CertificateFormData = z.infer<typeof certificateSchema>;

export const skillsFieldSchema = z.object({
    languages: z.array(languageSkillSchema).optional(),
    software_skills: z
        .object({
            specialized: z.array(softwareSkillSchema).optional(),
            general: z.array(softwareSkillSchema).optional(),
        })
        .optional(),
    certificates: z.array(certificateSchema).optional(),
    special_skills: z.array(z.string().max(100)).optional(),
});

export type SkillsFormData = z.infer<typeof skillsFieldSchema>;

/**
 * Per-field schemas for use with TanStack Form validators.
 */
export const fieldSchemas = {
    languages: z.array(languageSkillSchema).optional(),
    language_item: languageSkillSchema,
    language: requiredText(t("questionnaire.validation.languageRequired"), 50),
    reading: numberField(1, t("questionnaire.validation.readingRequired"), 4),
    writing: numberField(1, t("questionnaire.validation.writingRequired"), 4),
    speaking: numberField(1, t("questionnaire.validation.speakingRequired"), 4),
    comprehension: numberField(1, t("questionnaire.validation.comprehensionRequired"), 4),
    software_skills: z
        .object({
            specialized: z.array(softwareSkillSchema).optional(),
            general: z.array(softwareSkillSchema).optional(),
        })
        .optional(),
    software_skill_item: softwareSkillSchema,
    software_skill_name: requiredText(t("questionnaire.validation.softwareNameRequired"), 100),
    certificates: z.array(certificateSchema).optional(),
    certificate_item: certificateSchema,
    certificate_title: requiredText(t("questionnaire.validation.certificateTitleRequired"), 100),
    special_skills: z.array(text(100, t("questionnaire.validation.maxChars100"))).optional(),
    special_skill_item: requiredText(t("questionnaire.validation.skillNameRequired"), 100),
} as const;

/**
 * Default (draft) values for the skills section, shared by the questionnaire,
 * CV, and employee profile forms.
 */
export function defaultSkills() {
    return {
        languages: [],
        certificates: [],
        special_skills: [],
        software_skills: { specialized: [], general: [] },
    };
}
