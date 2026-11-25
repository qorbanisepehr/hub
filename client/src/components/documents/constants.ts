import { t } from "@/lib/i18n";

/**
 * Document-category slugs and field-key labels shared across every person
 * bank (questionnaire, CV, employee) and the document components. The slugs
 * mirror `document_categories.slug` on the server.
 */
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
