import type {
    ValidationSection,
    DocumentRequirementSpec,
} from "@/lib/validation-helpers";
import { t } from "@/lib/i18n";

import type { CvStatus } from "./types";

// Shared option lists are reused cross-domain from the questionnaire feature to
// avoid duplicating the same Persian option labels in two places.
export {
    LANGUAGE_LEVEL_OPTIONS,
    SOFTWARE_LEVEL_OPTIONS,
    YES_NO_OPTIONS,
    parseBoolean,
} from "@/features/questionnaire/constants";

export const CV_ENTITY = "cv";

export const CV_WIZARD_STEPS = [
    { id: 0, label: t("cv.steps.personal"), description: t("cv.steps.personalDescription"), key: "personal_info" },
    { id: 1, label: t("cv.steps.contact"), description: t("cv.steps.contactDescription"), key: "contact_info" },
    { id: 2, label: t("cv.steps.education"), description: t("cv.steps.educationDescription"), key: "education" },
    { id: 3, label: t("cv.steps.workExperience"), description: t("cv.steps.workExperienceDescription"), key: "work_experience" },
    { id: 4, label: t("cv.steps.skills"), description: t("cv.steps.skillsDescription"), key: "skills" },
    { id: 5, label: t("cv.steps.training"), description: t("cv.steps.trainingDescription"), key: "training" },
    { id: 6, label: t("cv.steps.additional"), description: t("cv.steps.additionalDescription"), key: "additional_info" },
    { id: 7, label: t("cv.steps.documents"), description: t("cv.steps.documentsDescription"), key: "documents" },
    { id: 8, label: t("cv.steps.summary"), description: t("cv.steps.summaryDescription"), key: "summary" },
] as const;

export const CV_DOC_CATEGORY_SLUGS = {
    RESUME: "resume",
    COVER_LETTER: "cover-letter",
    OTHER_DOCUMENTS: "other-documents",
    PERSONNEL_PHOTO: "personnel-photo",
    ACADEMIC_DEGREE: "academic-degree",
} as const;

// Identity fields live on the real columns, not inside the JSONB section, so
// they need extra match prefixes when grouping errors by section.
const CV_SECTION_IDENTITY_MATCH: Record<string, string[]> = {
    personal_info: ["first_name", "last_name"],
    contact_info: ["email", "mobile"],
};

export const CV_VALIDATION_SECTIONS: ValidationSection[] = CV_WIZARD_STEPS.filter(
    (step) => step.key !== "summary",
).map((step) => ({
    key: step.key,
    label: step.label,
    match: [step.key, ...(CV_SECTION_IDENTITY_MATCH[step.key] ?? [])],
}));

export const CV_DOC_REQUIREMENTS: DocumentRequirementSpec[] = [
    { slug: CV_DOC_CATEGORY_SLUGS.RESUME, label: t("cv.docs.resume"), required: true, max: 1 },
    { slug: CV_DOC_CATEGORY_SLUGS.COVER_LETTER, label: t("cv.docs.coverLetter"), max: 1 },
    { slug: CV_DOC_CATEGORY_SLUGS.OTHER_DOCUMENTS, label: t("cv.docs.otherDocuments"), max: 3 },
    { slug: CV_DOC_CATEGORY_SLUGS.PERSONNEL_PHOTO, label: t("cv.docs.personnelPhoto"), max: 1 },
];

export const CV_STATUS_LABELS: Record<CvStatus, string> = {
    draft: t("cv.status.draft"),
    submitted: t("cv.status.submitted"),
    approved: t("cv.status.approved"),
    rejected: t("cv.status.rejected"),
};

export const CV_STATUS_BADGE_VARIANTS: Record<
    CvStatus,
    "default" | "secondary" | "outline" | "success" | "warning" | "destructive"
> = {
    draft: "secondary",
    submitted: "warning",
    approved: "success",
    rejected: "destructive",
};

export const CV_STATUS_OPTIONS = (Object.entries(CV_STATUS_LABELS) as [
    CvStatus,
    string,
][]).map(([value, label]) => ({ value, label }));
