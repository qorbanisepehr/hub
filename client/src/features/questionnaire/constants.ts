import type {
    ValidationSection,
    DocumentRequirementSpec,
} from "@/lib/validation-helpers";
import { t } from "@/lib/i18n";

export const GENDER_OPTIONS = [
    { value: "male", label: t("questionnaire.options.gender.male") },
    { value: "female", label: t("questionnaire.options.gender.female") },
];

export const MARITAL_STATUS_OPTIONS = [
    { value: "single", label: t("questionnaire.options.maritalStatus.single") },
    { value: "married", label: t("questionnaire.options.maritalStatus.married") },
];

/** Statuses treated as «معافیت» (exemptions); their start date is required. */
export const MILITARY_EXEMPTION_STATUSES = [
    "guardian_exemption",
    "medical_exemption",
    "education_exemption",
    "leader_pardon",
] as const;

/** Statuses whose start date (from) is required: «امریه» plus exemptions. */
export const MILITARY_STATUS_REQUIRES_START_DATE: ReadonlySet<string> = new Set(
    ["amrieh", ...MILITARY_EXEMPTION_STATUSES],
);

export const MILITARY_STATUS_OTHER = "other";

/** Physical conditions that count as a disability, revealing the disability-type select. */
export const DISABLED_PHYSICAL_CONDITIONS: ReadonlySet<string> = new Set([
    "disabled",
    "severely_disabled",
]);

export const LANGUAGE_LEVEL_OPTIONS = [
    { value: "10", label: t("questionnaire.options.languageLevel.p10") },
    { value: "30", label: t("questionnaire.options.languageLevel.p30") },
    { value: "50", label: t("questionnaire.options.languageLevel.p50") },
    { value: "70", label: t("questionnaire.options.languageLevel.p70") },
    { value: "90", label: t("questionnaire.options.languageLevel.p90") },
    { value: "100", label: t("questionnaire.options.languageLevel.p100") },
];

export const SOFTWARE_LEVEL_OPTIONS = [
    { value: "1", label: t("questionnaire.options.softwareLevel.l1") },
    { value: "2", label: t("questionnaire.options.softwareLevel.l2") },
    { value: "3", label: t("questionnaire.options.softwareLevel.l3") },
    { value: "4", label: t("questionnaire.options.softwareLevel.l4") },
];

/** Jalali (Persian) month names, in calendar order. */
export const JALALI_MONTH_OPTIONS = [
    { value: "farvardin", label: t("questionnaire.options.jalaliMonth.farvardin") },
    { value: "ordibehesht", label: t("questionnaire.options.jalaliMonth.ordibehesht") },
    { value: "khordad", label: t("questionnaire.options.jalaliMonth.khordad") },
    { value: "tir", label: t("questionnaire.options.jalaliMonth.tir") },
    { value: "mordad", label: t("questionnaire.options.jalaliMonth.mordad") },
    { value: "shahrivar", label: t("questionnaire.options.jalaliMonth.shahrivar") },
    { value: "mehr", label: t("questionnaire.options.jalaliMonth.mehr") },
    { value: "aban", label: t("questionnaire.options.jalaliMonth.aban") },
    { value: "azar", label: t("questionnaire.options.jalaliMonth.azar") },
    { value: "dey", label: t("questionnaire.options.jalaliMonth.dey") },
    { value: "bahman", label: t("questionnaire.options.jalaliMonth.bahman") },
    { value: "esfand", label: t("questionnaire.options.jalaliMonth.esfand") },
];

export const YES_NO_OPTIONS = [
    { value: "true", label: t("questionnaire.options.yesNo.yes") },
    { value: "false", label: t("questionnaire.options.yesNo.no") },
];

export const parseBoolean = (val: string): boolean => val === "true";

export const EMPLOYMENT_TYPE_OPTIONS = [
    { value: "full_time", label: t("questionnaire.options.employmentType.fullTime") },
    { value: "part_time", label: t("questionnaire.options.employmentType.partTime") },
];

export const CURRENTLY_EMPLOYED_OPTIONS = [
    { value: "true", label: t("questionnaire.options.currentlyEmployed.yes") },
    { value: "false", label: t("questionnaire.options.currentlyEmployed.no") },
];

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

export const DOC_CATEGORY_SLUGS = {
    NATIONAL_CARD: "national-card",
    BIRTH_CERTIFICATE: "birth-certificate",
    PERSONNEL_PHOTO: "personnel-photo",
    ACADEMIC_DEGREE: "academic-degree",
    LANGUAGE_CERTIFICATE: "language-certificate",
    COURSE_CERTIFICATES: "course-certificates",
    SKILL_CERTIFICATE: "skill-certificate",
    EMPLOYMENT_CERTIFICATE: "employment-certificate",
    RESEARCH_DOCUMENTS: "research-documents",
    RESUME: "resume",
    COVER_LETTER: "cover-letter",
    OTHER_DOCUMENTS: "other-documents",
    SIGNATURE_SAMPLE: "signature-sample",
    MILITARY_CARD: "military-card",
    INQUIRY_RESULT: "inquiry-result",

    CONTRACT: "contract",
    PAYSLIP: "payslip",
    SALARY_DEDUCTION_LETTER: "salary-deduction-letter",
    SALARY_DECREE: "salary-decree",
    INITIAL_SALARY: "initial-salary",
    SALARY_CHANGE: "salary-change",
    FINANCIAL_AFFIDAVIT: "financial-affidavit",
    SUPPLEMENTARY_INSURANCE_FORM: "supplementary-insurance-form",
    INSURANCE_HISTORY: "insurance-history",
    INSURANCE_HISTORY_RIAL: "insurance-history-rial",
    INSURANCE_HISTORY_SUMMARY: "insurance-history-summary",
    INSURANCE_HISTORY_RIAL_SUMMARY: "insurance-history-rial-summary",
    INSURANCE_HISTORY_OVERALL: "insurance-history-overall",
    INSURANCE_LAST_JOB_TITLES: "insurance-last-job-titles",
} as const;

export const FIELD_KEY_LABELS: Record<string, string> = {
    front: t("questionnaire.docs.front"),
    back: t("questionnaire.docs.back"),
    "page-1": t("questionnaire.docs.page1"),
    "page-2": t("questionnaire.docs.page2"),
    "page-3": t("questionnaire.docs.page3"),
    "page-4": t("questionnaire.docs.page4"),
    "page-extra": t("questionnaire.docs.page5"),
    photo: t("questionnaire.docs.personnelPhoto"),
};

export function getFieldKeyLabel(fieldKey?: string | null): string | null {
    if (!fieldKey) return null;
    return FIELD_KEY_LABELS[fieldKey] ?? fieldKey;
}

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
