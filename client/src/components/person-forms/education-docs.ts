import type { RowDocCategory } from "@/features/documents/docs-feedback";

import { DOC_CATEGORY_SLUGS } from "@/components/documents/constants";
import { t } from "@/lib/i18n";

/** Categories each education row requires, with display labels. */
export const EDUCATION_ROW_DOC_CATEGORIES: RowDocCategory[] = [
    { slug: DOC_CATEGORY_SLUGS.ACADEMIC_DEGREE, label: t("questionnaire.docs.academicDegree") },
];

/** Row heading used in feedback messages: «سابقه تحصیلی ۱» (Persian digits). */
export function educationRowLabel(_row: unknown, index: number): string {
    return t("questionnaire.docs.educationRow", { n: (index + 1).toLocaleString("fa-IR") });
}
