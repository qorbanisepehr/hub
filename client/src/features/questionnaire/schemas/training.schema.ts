import { z } from "zod";

import { requiredText, text } from "@/lib/zod-primitives";
import { t } from "@/lib/i18n";

export const trainingCourseSchema = z.object({
    course_name: requiredText(t("questionnaire.validation.courseNameRequired"), 100),
    duration: text(50, t("questionnaire.validation.maxChars50")),
    institution: text(100, t("questionnaire.validation.maxChars100")),
    held_at: text(),
    certificate: text(100, t("questionnaire.validation.maxChars100")),
    evaluation: text(1000, t("questionnaire.validation.maxChars1000")),
});

export type TrainingCourseFormData = z.infer<typeof trainingCourseSchema>;

export const researchSchema = z.object({
    title: requiredText(t("questionnaire.validation.researchTitleRequired"), 255),
});

export type ResearchFormData = z.infer<typeof researchSchema>;

export const trainingFieldSchema = z.object({
    training_courses: z.array(trainingCourseSchema).optional(),
    professional_memberships: text(1000),
    researches: z.array(researchSchema).optional(),
});

export type TrainingFormData = z.infer<typeof trainingFieldSchema>;

/**
 * Per-field schemas for use with TanStack Form validators.
 */
export const fieldSchemas = {
    training_courses: z.array(trainingCourseSchema).optional(),
    training_course_item: trainingCourseSchema,
    course_name: requiredText(t("questionnaire.validation.courseNameRequired"), 100),
    duration: text(50, t("questionnaire.validation.maxChars50")),
    institution: text(100, t("questionnaire.validation.maxChars100")),
    held_at: text(),
    certificate: text(100, t("questionnaire.validation.maxChars100")),
    researches: z.array(researchSchema).optional(),
    research_item: researchSchema,
    research_title: requiredText(t("questionnaire.validation.researchTitleRequired"), 255),
    professional_memberships: text(1000, t("questionnaire.validation.maxChars1000")),
} as const;

/**
 * Default (draft) values for the training section, shared by the
 * questionnaire, CV, and employee profile forms.
 */
export function defaultTraining() {
    return {
        training_courses: [],
        professional_memberships: "",
        researches: [],
    };
}
