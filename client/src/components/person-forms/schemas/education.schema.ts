import { z } from "zod";

import { numberField, requiredText, text } from "@/lib/zod-primitives";
import { t } from "@/lib/i18n";

export const educationRecordSchema = z
    .object({
        degree: requiredText(t("questionnaire.validation.degreeRequired"), 50),
        field: requiredText(t("questionnaire.validation.fieldOfStudyRequired"), 100),
        orientation: text(100, t("questionnaire.validation.maxChars100")),
        institution: requiredText(t("questionnaire.validation.universityRequired"), 100),
        location: text(100, t("questionnaire.validation.maxChars100")),
        from: requiredText(t("questionnaire.validation.startDateRequired")),
        to: requiredText(t("questionnaire.validation.endDateRequired")),
        thesis_title: text(255, t("questionnaire.validation.maxChars255")),
        graduation_date: requiredText(t("questionnaire.validation.graduationDateRequired")),
        gpa: requiredText(t("questionnaire.validation.gpaRequired"), 10),
    })
    .superRefine((data, ctx) => {
        if (data.from && data.to && data.to < data.from) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: t("questionnaire.validation.endBeforeStudyStart"),
                path: ["to"],
            });
        }
    });

export type EducationRecordFormData = z.infer<typeof educationRecordSchema>;

export const educationFieldSchema = z
    .object({
        education_records: z.array(educationRecordSchema).min(1, t("questionnaire.validation.minOneEducationRecord")),
        is_student: z.boolean().optional(),
        student_degree: text(50),
        student_field: text(100),
        student_university: text(100),
        student_country: text(100),
        student_city: text(100),
        student_semester: numberField(1, t("questionnaire.validation.semesterMin")),
        passed_units: numberField(0, t("questionnaire.validation.unitsNegative")),
        remaining_units: numberField(0, t("questionnaire.validation.unitsNegative")),
        student_gpa: text(10),
        study_start: text(),
        expected_graduation: text(),
        thesis_submitted: z.boolean().optional(),
        student_thesis_title: text(255),
        free_days_per_week: numberField(0, t("questionnaire.validation.freeDaysNegative"), 7),
        education_description: text(1000),
    })
    .superRefine((data, ctx) => {
        if (data.is_student) {
            const studentFields = [
                { key: "student_degree", msg: t("questionnaire.validation.studentDegreeRequired") },
                { key: "student_field", msg: t("questionnaire.validation.fieldOfStudyRequired") },
                { key: "student_university", msg: t("questionnaire.validation.universityRequired") },
                { key: "student_country", msg: t("questionnaire.validation.countryRequired") },
                { key: "student_city", msg: t("questionnaire.validation.cityRequired") },
                { key: "student_gpa", msg: t("questionnaire.validation.gpaRequired") },
                { key: "study_start", msg: t("questionnaire.validation.studyStartRequired") },
                { key: "expected_graduation", msg: t("questionnaire.validation.expectedGraduationRequired") },
            ] as const;
            for (const field of studentFields) {
                if (!data[field.key]) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        message: field.msg,
                        path: [field.key],
                    });
                }
            }
        }
        if (data.thesis_submitted && !data.student_thesis_title) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: t("questionnaire.validation.thesisTitleRequired"),
                path: ["student_thesis_title"],
            });
        }
    });

export type EducationFormData = z.infer<typeof educationFieldSchema>;

/**
 * Per-field schemas for use with TanStack Form validators.
 */
export const fieldSchemas = {
    education_records: z
        .array(z.object({}))
        .min(1, t("questionnaire.validation.minOneEducationRecord")),
    education_records_item: educationRecordSchema,
    student_degree: requiredText(t("questionnaire.validation.studentDegreeRequired"), 50),
    student_field: requiredText(t("questionnaire.validation.fieldOfStudyRequired"), 100),
    student_university: requiredText(t("questionnaire.validation.universityNameRequired"), 100),
    student_country: requiredText(t("questionnaire.validation.countryRequired"), 100),
    student_city: requiredText(t("questionnaire.validation.cityRequired"), 100),
    student_gpa: requiredText(t("questionnaire.validation.gpaRequired"), 10),
    study_start: requiredText(t("questionnaire.validation.studyStartRequired")),
    expected_graduation: requiredText(t("questionnaire.validation.expectedGraduationRequired")),
    student_thesis_title: requiredText(t("questionnaire.validation.thesisTitleRequired"), 255),
} as const;

/**
 * Default (draft) values for the education section, shared by the
 * questionnaire, CV, and employee profile forms.
 */
export function defaultEducation() {
    return {
        education_records: [],
        is_student: false,
        student_degree: "",
        student_field: "",
        student_university: "",
        student_country: "",
        student_city: "",
        student_semester: null,
        passed_units: null,
        remaining_units: null,
        student_gpa: "",
        study_start: "",
        expected_graduation: "",
        thesis_submitted: false,
        student_thesis_title: "",
        free_days_per_week: null,
        education_description: "",
    };
}
