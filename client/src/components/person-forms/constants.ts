import { t } from "@/lib/i18n";
import { JALALI_MONTHS } from "@/lib/jalali";

/**
 * Person-domain option lists and special values shared by the profile
 * sections (personal info, education, skills, training, employment). The
 * labels live in the questionnaire dictionary section — the historical home
 * of these forms — and stay there to avoid a dictionary-wide key rename.
 */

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

/** Stored month keys for the Jalali-month question, in calendar order. */
const JALALI_MONTH_KEYS = [
    "farvardin",
    "ordibehesht",
    "khordad",
    "tir",
    "mordad",
    "shahrivar",
    "mehr",
    "aban",
    "azar",
    "dey",
    "bahman",
    "esfand",
] as const;

/**
 * Jalali month select. Labels are calendar data from lib/jalali's
 * JALALI_MONTHS — the same single source the date picker and the meeting
 * calendar render from — and the values stay the stored Latin month keys.
 */
export const JALALI_MONTH_OPTIONS: { value: string; label: string }[] =
    JALALI_MONTHS.map((label, index) => ({
        value: JALALI_MONTH_KEYS[index]!,
        label,
    }));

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
