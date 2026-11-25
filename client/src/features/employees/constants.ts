import {
    DOC_CATEGORY_SLUGS,
} from "@/components/documents/constants";
import { t } from "@/lib/i18n";
import type {
    DocumentRequirementSpec,
    ValidationSection,
} from "@/lib/validation-helpers";

export const employmentLabels: Record<string, string> = {
    official: t("employees.status.official"),
    contractual: t("employees.status.contractual"),
    "project-based": t("employees.status.projectBased"),
};

export const statusLabels: Record<string, string> = {
    active: t("common.active"),
    inactive: t("common.inactive"),
    suspended: t("employees.status.suspended"),
};

export const statusVariants: Record<
    string,
    "default" | "secondary" | "destructive"
> = {
    active: "default",
    inactive: "secondary",
    suspended: "destructive",
};

// Stored as the Persian form-option label (the same convention as the
// questionnaire), so there is no key → label mapping to keep.
export const EMPLOYEE_SECTIONS = [
    {
        key: "personal_info",
        label: t("employees.sections.personal"),
        description: t("employees.sections.personalDescription"),
    },
    {
        key: "contact_info",
        label: t("employees.sections.contact"),
        description: t("employees.sections.contactDescription"),
    },
    {
        key: "employment",
        label: t("employees.sections.employment"),
        description: t("employees.sections.employmentDescription"),
    },
    {
        key: "education",
        label: t("employees.sections.education"),
        description: t("employees.sections.educationDescription"),
    },
    {
        key: "social_insurance",
        label: t("employees.sections.socialInsurance"),
        description: t("employees.sections.socialInsuranceDescription"),
    },
    {
        key: "contracts",
        label: t("employees.sections.contracts"),
        description: t("employees.sections.contractsDescription"),
    },
    {
        key: "financial",
        label: t("employees.sections.financial"),
        description: t("employees.sections.financialDescription"),
    },
    {
        key: "supplementary_insurance",
        label: t("employees.sections.supplementary"),
        description: t("employees.sections.supplementaryDescription"),
    },
    {
        key: "work_experience",
        label: t("employees.sections.workHistory"),
        description: t("employees.sections.workHistoryDescription"),
    },
    {
        key: "skills",
        label: t("employees.sections.skills"),
        description: t("employees.sections.skillsDescription"),
    },
    {
        key: "training",
        label: t("employees.sections.training"),
        description: t("employees.sections.trainingDescription"),
    },
    {
        key: "additional_info",
        label: t("employees.sections.additional"),
        description: t("employees.sections.additionalDescription"),
    },
    {
        key: "dependents",
        label: t("employees.sections.dependents"),
        description: t("employees.sections.dependentsDescription"),
    },
    {
        key: "document_inquiries",
        label: t("employees.sections.inquiries"),
        description: t("employees.sections.inquiriesDescription"),
    },
] as const;

export const EMPLOYEE_DOCUMENTS_TAB = {
    key: "documents",
    label: t("employees.sections.documents"),
    description: t("employees.sections.documentsDescription"),
} as const;

export const EMPLOYEE_LINKED_USER_TAB = {
    key: "linked_user",
    label: t("employees.sections.linkedUser"),
    description: t("employees.sections.linkedUserDescription"),
} as const;

export const EMPLOYEE_REVIEW_TAB = {
    key: "review",
    label: t("employees.sections.review"),
    description: t("employees.sections.reviewDescription"),
} as const;

/**
 * Maps each employee section to the document categories shown inside its card
 * on the review tab and the read-only profile view. The same categories drive
 * the section/field placement rules for employee uploads.
 */
export const EMPLOYEE_SECTION_DOCS: { key: string; slugs: string[] }[] = [
    {
        key: "personal_info",
        slugs: [
            DOC_CATEGORY_SLUGS.PERSONNEL_PHOTO,
            DOC_CATEGORY_SLUGS.NATIONAL_CARD,
            DOC_CATEGORY_SLUGS.BIRTH_CERTIFICATE,
        ],
    },
    {
        key: "employment",
        slugs: [DOC_CATEGORY_SLUGS.RESUME, DOC_CATEGORY_SLUGS.COVER_LETTER],
    },
    {
        key: "education",
        slugs: [DOC_CATEGORY_SLUGS.ACADEMIC_DEGREE],
    },
    {
        key: "social_insurance",
        slugs: [
            DOC_CATEGORY_SLUGS.INSURANCE_HISTORY,
            DOC_CATEGORY_SLUGS.INSURANCE_HISTORY_RIAL,
            DOC_CATEGORY_SLUGS.INSURANCE_HISTORY_SUMMARY,
            DOC_CATEGORY_SLUGS.INSURANCE_HISTORY_RIAL_SUMMARY,
            DOC_CATEGORY_SLUGS.INSURANCE_HISTORY_OVERALL,
            DOC_CATEGORY_SLUGS.INSURANCE_LAST_JOB_TITLES,
        ],
    },
    {
        key: "contracts",
        slugs: [DOC_CATEGORY_SLUGS.CONTRACT],
    },
    {
        key: "financial",
        slugs: [
            DOC_CATEGORY_SLUGS.PAYSLIP,
            DOC_CATEGORY_SLUGS.SALARY_DEDUCTION_LETTER,
            DOC_CATEGORY_SLUGS.SALARY_DECREE,
            DOC_CATEGORY_SLUGS.INITIAL_SALARY,
            DOC_CATEGORY_SLUGS.SALARY_CHANGE,
            DOC_CATEGORY_SLUGS.FINANCIAL_AFFIDAVIT,
        ],
    },
    {
        key: "supplementary_insurance",
        slugs: [DOC_CATEGORY_SLUGS.SUPPLEMENTARY_INSURANCE_FORM],
    },
    {
        key: "work_experience",
        slugs: [DOC_CATEGORY_SLUGS.EMPLOYMENT_CERTIFICATE],
    },
    {
        key: "skills",
        slugs: [
            DOC_CATEGORY_SLUGS.LANGUAGE_CERTIFICATE,
            DOC_CATEGORY_SLUGS.COURSE_CERTIFICATES,
            DOC_CATEGORY_SLUGS.SKILL_CERTIFICATE,
        ],
    },
    {
        key: "training",
        slugs: [
            DOC_CATEGORY_SLUGS.COURSE_CERTIFICATES,
            DOC_CATEGORY_SLUGS.RESEARCH_DOCUMENTS,
        ],
    },
    {
        key: "dependents",
        slugs: [DOC_CATEGORY_SLUGS.NATIONAL_CARD, DOC_CATEGORY_SLUGS.BIRTH_CERTIFICATE],
    },
    {
        key: "document_inquiries",
        slugs: [DOC_CATEGORY_SLUGS.INQUIRY_RESULT],
    },
];

/**
 * Per-category document requirements enforced in the review tab's
 * «بررسی اعتبار» summary. Identity docs are required because the employee
 * documents section always exposes an upload for them (personnel-photo has no
 * upload field for employees, so it is intentionally not required).
 */
export const EMPLOYEE_DOC_REQUIREMENTS: DocumentRequirementSpec[] = [
    {
        slug: DOC_CATEGORY_SLUGS.NATIONAL_CARD,
        label: t("employees.docs.nationalCard"),
        required: true,
        max: 1,
        requiredFields: [
            { fieldKey: "front", label: t("employees.docs.front") },
            { fieldKey: "back", label: t("employees.docs.back") },
        ],
    },
    {
        slug: DOC_CATEGORY_SLUGS.BIRTH_CERTIFICATE,
        label: t("employees.docs.birthCertificate"),
        required: true,
        max: 1,
        requiredFields: [
            { fieldKey: "page-1", label: t("employees.docs.pageOne") },
            { fieldKey: "page-2", label: t("employees.docs.pageTwo") },
            { fieldKey: "page-3", label: t("employees.docs.pageThree") },
            { fieldKey: "page-4", label: t("employees.docs.pageFour") },
        ],
    },
    {
        slug: DOC_CATEGORY_SLUGS.SIGNATURE_SAMPLE,
        label: t("employees.docs.signature"),
        required: true,
    },
    {
        slug: DOC_CATEGORY_SLUGS.MILITARY_CARD,
        label: t("employees.docs.militaryCard"),
    },
    { slug: DOC_CATEGORY_SLUGS.RESUME, label: t("employees.docs.resume"), required: true },
    { slug: DOC_CATEGORY_SLUGS.ACADEMIC_DEGREE, label: t("employees.docs.academicDegree") },
    { slug: DOC_CATEGORY_SLUGS.LANGUAGE_CERTIFICATE, label: t("employees.docs.languageCertificate") },
    { slug: DOC_CATEGORY_SLUGS.COURSE_CERTIFICATES, label: t("employees.docs.courseCertificates") },
    {
        slug: DOC_CATEGORY_SLUGS.SKILL_CERTIFICATE,
        label: t("employees.docs.skillCertificate"),
        max: 1,
    },
    {
        slug: DOC_CATEGORY_SLUGS.EMPLOYMENT_CERTIFICATE,
        label: t("employees.docs.employmentCertificate"),
    },
    {
        slug: DOC_CATEGORY_SLUGS.RESEARCH_DOCUMENTS,
        label: t("employees.docs.researchDocuments"),
        max: 1,
    },
    { slug: DOC_CATEGORY_SLUGS.COVER_LETTER, label: t("employees.docs.coverLetter"), max: 1 },
    {
        slug: DOC_CATEGORY_SLUGS.CONTRACT,
        label: t("employees.docs.contract"),
    },
    {
        slug: DOC_CATEGORY_SLUGS.PAYSLIP,
        label: t("employees.docs.payslip"),
    },
    {
        slug: DOC_CATEGORY_SLUGS.SALARY_DEDUCTION_LETTER,
        label: t("employees.docs.salaryDeductionLetter"),
    },
    {
        slug: DOC_CATEGORY_SLUGS.SALARY_DECREE,
        label: t("employees.docs.salaryDecree"),
    },
    {
        slug: DOC_CATEGORY_SLUGS.INITIAL_SALARY,
        label: t("employees.docs.initialSalary"),
        max: 1,
    },
    {
        slug: DOC_CATEGORY_SLUGS.SALARY_CHANGE,
        label: t("employees.docs.salaryChange"),
    },
    {
        slug: DOC_CATEGORY_SLUGS.FINANCIAL_AFFIDAVIT,
        label: t("employees.docs.financialAffidavit"),
        max: 1,
    },
    {
        slug: DOC_CATEGORY_SLUGS.SUPPLEMENTARY_INSURANCE_FORM,
        label: t("employees.docs.supplementaryForm"),
        max: 1,
    },
    {
        slug: DOC_CATEGORY_SLUGS.INSURANCE_HISTORY,
        label: t("employees.docs.insuranceHistory"),
        max: 1,
    },
    {
        slug: DOC_CATEGORY_SLUGS.INSURANCE_HISTORY_RIAL,
        label: t("employees.docs.insuranceHistoryList"),
        max: 1,
    },
    {
        slug: DOC_CATEGORY_SLUGS.INSURANCE_HISTORY_SUMMARY,
        label: t("employees.docs.insuranceHistorySummary"),
        max: 1,
    },
    {
        slug: DOC_CATEGORY_SLUGS.INSURANCE_HISTORY_RIAL_SUMMARY,
        label: t("employees.docs.insuranceHistoryListSummary"),
        max: 1,
    },
    {
        slug: DOC_CATEGORY_SLUGS.INSURANCE_HISTORY_OVERALL,
        label: t("employees.docs.insuranceHistoryOverall"),
        max: 1,
    },
    {
        slug: DOC_CATEGORY_SLUGS.INSURANCE_LAST_JOB_TITLES,
        label: t("employees.docs.insuranceLastJobTitles"),
        max: 1,
    },
    { slug: DOC_CATEGORY_SLUGS.OTHER_DOCUMENTS, label: t("employees.docs.other"), max: 3 },
];

/**
 * Categories whose pages are required PER dependent row (mirrors
 * DependentsSection::dependentDocumentRequirements on the server — the page
 * counts themselves always come from the requirements endpoint, never
 * hardcoded here; only the display labels live on the client).
 */
export const DEPENDENT_DOC_CATEGORIES: {
    slug: string;
    label: string;
}[] = [
    { slug: DOC_CATEGORY_SLUGS.NATIONAL_CARD, label: t("employees.docs.nationalCard") },
    { slug: DOC_CATEGORY_SLUGS.BIRTH_CERTIFICATE, label: t("employees.docs.birthCertificate") },
];

// Identity fields live on the real columns, not inside the JSONB section, so
// they need extra match prefixes when grouping errors by section.
const EMPLOYEE_SECTION_IDENTITY_MATCH: Record<string, string[]> = {
    personal_info: ["first_name", "last_name"],
    contact_info: ["email", "mobile"],
};

export const EMPLOYEE_VALIDATION_SECTIONS: ValidationSection[] =
    EMPLOYEE_SECTIONS.map((section) => ({
        key: section.key,
        label: section.label,
        match: [
            section.key,
            ...(EMPLOYEE_SECTION_IDENTITY_MATCH[section.key] ?? []),
        ],
    }));
