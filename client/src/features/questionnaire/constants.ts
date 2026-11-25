import type {
    ValidationSection,
    DocumentRequirementSpec,
} from "@/lib/validation-helpers";
import { t } from "@/lib/i18n";
import { DOC_CATEGORY_SLUGS } from "@/components/documents/constants";

export type QuestionnaireStatus = "draft" | "submitted" | "reviewed";

export const QUESTIONNAIRE_STATUS_LABELS: Record<QuestionnaireStatus, string> = {
    draft: t("questionnaire.status.draft"),
    submitted: t("questionnaire.status.submitted"),
    reviewed: t("questionnaire.status.reviewed"),
};

export const QUESTIONNAIRE_STATUS_BADGE_VARIANTS: Record<
    QuestionnaireStatus,
    "default" | "secondary" | "outline" | "success" | "warning" | "destructive"
> = {
    draft: "secondary",
    submitted: "warning",
    reviewed: "success",
};

/** Select options for the management list's status filter. */
export const QUESTIONNAIRE_STATUS_OPTIONS = (
    Object.entries(QUESTIONNAIRE_STATUS_LABELS) as [
        QuestionnaireStatus,
        string,
    ][]
).map(([value, label]) => ({ value, label }));

export const WIZARD_STEPS = [
    {
        id: 0,
        label: t("questionnaire.steps.personal"),
        description: t("questionnaire.steps.personalDescription"),
        key: "personal_info",
    },
    {
        id: 1,
        label: t("questionnaire.steps.contact"),
        description: t("questionnaire.steps.contactDescription"),
        key: "contact_info",
    },
    {
        id: 2,
        label: t("questionnaire.steps.education"),
        description: t("questionnaire.steps.educationDescription"),
        key: "education",
    },
    {
        id: 3,
        label: t("questionnaire.steps.workExperience"),
        description: t("questionnaire.steps.workExperienceDescription"),
        key: "work_experience",
    },
    {
        id: 4,
        label: t("questionnaire.steps.skills"),
        description: t("questionnaire.steps.skillsDescription"),
        key: "skills",
    },
    {
        id: 5,
        label: t("questionnaire.steps.training"),
        description: t("questionnaire.steps.trainingDescription"),
        key: "training",
    },
    {
        id: 6,
        label: t("questionnaire.steps.additional"),
        description: t("questionnaire.steps.additionalDescription"),
        key: "additional_info",
    },
    {
        id: 7,
        label: t("questionnaire.steps.jobRequest"),
        description: t("questionnaire.steps.jobRequestDescription"),
        key: "job_request",
    },
    {
        id: 8,
        label: t("questionnaire.steps.documents"),
        description: t("questionnaire.steps.documentsDescription"),
        key: "documents",
    },
    {
        id: 9,
        label: t("questionnaire.steps.summary"),
        description: t("questionnaire.steps.summaryDescription"),
        key: "summary",
    },
] as const;

// Identity fields live on the real columns, not inside the JSONB section, so
// they need extra match prefixes when grouping errors by section.
const QUESTIONNAIRE_SECTION_IDENTITY_MATCH: Record<string, string[]> = {
    personal_info: ["first_name", "last_name"],
    contact_info: ["email", "mobile"],
};

export const QUESTIONNAIRE_VALIDATION_SECTIONS: ValidationSection[] =
    WIZARD_STEPS.filter((step) => step.key !== "summary").map((step) => ({
        key: step.key,
        label: step.label,
        match: [
            step.key,
            ...(QUESTIONNAIRE_SECTION_IDENTITY_MATCH[step.key] ?? []),
        ],
    }));

export const QUESTIONNAIRE_DOC_REQUIREMENTS: DocumentRequirementSpec[] = [
    {
        slug: DOC_CATEGORY_SLUGS.NATIONAL_CARD,
        label: t("questionnaire.docs.nationalCard"),
        required: true,
        max: 1,
        requiredFields: [
            { fieldKey: "front", label: t("questionnaire.docs.front") },
            { fieldKey: "back", label: t("questionnaire.docs.back") },
        ],
    },
    {
        slug: DOC_CATEGORY_SLUGS.BIRTH_CERTIFICATE,
        label: t("questionnaire.docs.birthCertificate"),
        required: true,
        max: 1,
        requiredFields: [
            { fieldKey: "page-1", label: t("questionnaire.docs.page1") },
            { fieldKey: "page-2", label: t("questionnaire.docs.page2") },
            { fieldKey: "page-3", label: t("questionnaire.docs.page3") },
            { fieldKey: "page-4", label: t("questionnaire.docs.page4") },
        ],
    },
    {
        slug: DOC_CATEGORY_SLUGS.PERSONNEL_PHOTO,
        label: t("questionnaire.docs.personnelPhoto"),
        required: true,
        max: 1,
    },
    { slug: DOC_CATEGORY_SLUGS.RESUME, label: t("questionnaire.docs.resume"), required: true },
    { slug: DOC_CATEGORY_SLUGS.ACADEMIC_DEGREE, label: t("questionnaire.docs.academicDegree") },
    { slug: DOC_CATEGORY_SLUGS.LANGUAGE_CERTIFICATE, label: t("questionnaire.docs.languageCertificate") },
    { slug: DOC_CATEGORY_SLUGS.COURSE_CERTIFICATES, label: t("questionnaire.docs.courseCertificate") },
    {
        slug: DOC_CATEGORY_SLUGS.SKILL_CERTIFICATE,
        label: t("questionnaire.docs.skillCertificate"),
        max: 1,
    },
    {
        slug: DOC_CATEGORY_SLUGS.EMPLOYMENT_CERTIFICATE,
        label: t("questionnaire.docs.employmentCertificate"),
        max: 1,
    },
    {
        slug: DOC_CATEGORY_SLUGS.RESEARCH_DOCUMENTS,
        label: t("questionnaire.docs.researchDocuments"),
        max: 1,
    },
    { slug: DOC_CATEGORY_SLUGS.COVER_LETTER, label: t("questionnaire.docs.coverLetter"), max: 1 },
    { slug: DOC_CATEGORY_SLUGS.OTHER_DOCUMENTS, label: t("questionnaire.docs.otherDocuments"), max: 3 },
];
