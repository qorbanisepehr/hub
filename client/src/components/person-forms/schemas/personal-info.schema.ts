import { z } from "zod";

import {
    birthCertificateNumber,
    getAge,
    idNumber,
} from "@/lib/field-rules";
import {
    optionEnum,
    optionEnumOptional,
    placeEnum,
    type OptionSource,
    type PlaceOption,
} from "@/features/form-options/schema";
import { numberField, requiredText, text } from "@/lib/zod-primitives";
import { t } from "@/lib/i18n";
import {
    MILITARY_STATUS_OTHER,
    MILITARY_STATUS_REQUIRES_START_DATE,
} from "@/components/person-forms/constants";

// Special values with structural meaning in the form logic (e.g. "when married
// the spouse employment field becomes required"). Form sections persist the
// stable value key, so these mirror the option value keys and the server-side rules.
export const GENDER_MALE = "male";
export const GENDER_FEMALE = "female";
export const MARITAL_SINGLE = "single";
export const MARITAL_MARRIED = "married";
export const SPOUSE_EMPLOYED = "employed";

export type PersonalInfoOptions = {
    gender: OptionSource[];
    blood_group: OptionSource[];
    marital_status: OptionSource[];
    spouse_employment_status: OptionSource[];
    military_status: OptionSource[];
    religion: OptionSource[];
    religion_sect: OptionSource[];
    /** Active `province` group options for combined place validation. */
    province: PlaceOption[];
    /** Active `city` group options; the city label plus parent province label. */
    birth_place: PlaceOption[];
};

export const requiredString = requiredText(t("questionnaire.validation.required"));

export function buildPersonalInfoSchemas(options: PersonalInfoOptions) {
    const gender = optionEnum(options.gender, t("questionnaire.validation.genderRequired"));
    const bloodGroup = optionEnum(options.blood_group, t("questionnaire.validation.bloodGroupRequired"));
    const maritalStatus = optionEnum(options.marital_status, t("questionnaire.validation.maritalStatusRequired"));
    const spouseEmployment = optionEnumOptional(
        options.spouse_employment_status,
        t("questionnaire.validation.spouseEmploymentRequired"),
    );
    const militaryStatusValue = optionEnum(
        options.military_status,
        t("questionnaire.validation.militaryStatusRequired"),
    );
    const religion = optionEnum(options.religion, t("questionnaire.validation.religionRequired"));
    const religionSect = optionEnum(options.religion_sect, t("questionnaire.validation.religionSectRequired"));
    const birthPlace = placeEnum(
        options.province,
        options.birth_place,
        t("questionnaire.validation.birthPlaceRequired"),
    );

    const militaryStatusSchema = z
        .object({
            status: militaryStatusValue,
            organization: requiredText(t("questionnaire.validation.organizationRequired"), 100),
            from: text(30),
            to: requiredText(t("questionnaire.validation.endDateRequired"), 30),
            reason: text(255),
        })
        .superRefine((data, ctx) => {
            if (MILITARY_STATUS_REQUIRES_START_DATE.has(data.status) && !data.from) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: t("questionnaire.validation.startDateRequired"),
                    path: ["from"],
                });
            }
            if (data.status === MILITARY_STATUS_OTHER && !data.reason) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: t("questionnaire.validation.descriptionRequired"),
                    path: ["reason"],
                });
            }
            if (data.from && data.to && data.to < data.from) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: t("questionnaire.validation.endBeforeStart"),
                    path: ["to"],
                });
            }
        });

    const personalInfoFieldSchema = z
        .object({
            gender,
            blood_group: bloodGroup,
            birth_date: requiredString,
            birth_place: birthPlace,
            birth_certificate_number: birthCertificateNumber(),
            father_name: requiredText(t("questionnaire.validation.required"), 100),
            religion,
            religion_sect: religionSect,
            marital_status: maritalStatus,
            first_name_en: text(100, t("questionnaire.validation.maxChars100")),
            last_name_en: text(100, t("questionnaire.validation.maxChars100")),
            dependents_count: numberField(0, t("questionnaire.validation.dependentsNegative")),
            children_count: numberField(0, t("questionnaire.validation.childrenNegative")),
            spouse_employment_status: spouseEmployment,
            spouse_job: text(100, t("questionnaire.validation.maxChars100")),
            military_status: militaryStatusSchema.optional(),
            id_number: idNumber(),
        })
        .superRefine((data, ctx) => {
            if (data.marital_status === MARITAL_MARRIED && !data.spouse_employment_status) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: t("questionnaire.validation.spouseEmploymentRequired"),
                    path: ["spouse_employment_status"],
                });
            }
            if (data.spouse_employment_status === SPOUSE_EMPLOYED && !data.spouse_job?.trim()) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: t("questionnaire.validation.spouseJobRequired"),
                    path: ["spouse_job"],
                });
            }
            if (data.gender === GENDER_MALE && !data.military_status) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: t("questionnaire.validation.militaryServiceRequired"),
                    path: ["military_status"],
                });
            }
        });

    /**
     * Per-field schemas for use with TanStack Form validators.
     */
    const fieldSchemas = {
        first_name: requiredText(t("questionnaire.validation.firstNameRequired"), 100),
        last_name: requiredText(t("questionnaire.validation.lastNameRequired"), 100),
        gender,
        birth_date: requiredText(t("questionnaire.validation.birthDateRequired")).refine(
            (val) => {
                if (!val) return true;
                return getAge(val) >= 18;
            },
            t("questionnaire.validation.minAge18"),
        ),
        marital_status: maritalStatus,
        id_number: idNumber(),
        blood_group: bloodGroup,
        birth_place: birthPlace,
        birth_certificate_number: birthCertificateNumber(),
        father_name: requiredText(t("questionnaire.validation.fatherNameRequired"), 100),
        religion,
        religion_sect: religionSect,
        first_name_en: text(100, t("questionnaire.validation.maxChars100")),
        last_name_en: text(100, t("questionnaire.validation.maxChars100")),
        dependents_count: numberField(0, t("questionnaire.validation.dependentsNegative")),
        children_count: numberField(0, t("questionnaire.validation.childrenNegative")),
        spouse_employment_status: spouseEmployment,
        spouse_job: requiredText(t("questionnaire.validation.spouseJobRequired"), 100),
        military_status: militaryStatusSchema,
    } as const;

    return { personalInfoFieldSchema, militaryStatusSchema, fieldSchemas };
}

export type PersonalInfoSchemas = ReturnType<typeof buildPersonalInfoSchemas>;

export type PersonalInfoFormData = z.infer<
    ReturnType<typeof buildPersonalInfoSchemas>["personalInfoFieldSchema"]
>;

/**
 * Default (draft) values for the personal info section, shared by the
 * questionnaire, CV, and employee profile forms.
 */
export function defaultPersonalInfo() {
    return {
        id_number: "",
        gender: "",
        birth_date: "",
        marital_status: "",
        first_name_en: "",
        last_name_en: "",
        birth_place: "",
        birth_certificate_number: "",
        father_name: "",
        religion: "",
        religion_sect: "",
        blood_group: "",
        dependents_count: null,
        children_count: null,
        spouse_employment_status: "",
        spouse_job: "",
        military_status: {
            status: "",
            organization: "",
            from: "",
            to: "",
            reason: "",
        },
    };
}

/**
 * Build the personal info section payload from the full form values. The
 * JSONB section is spread first so the top-level identity fields win: the
 * JSONB copy of first/last name is stale and must never overwrite what the
 * user just typed.
 */
export function toPersonalInfoPayload(values: {
    first_name?: string;
    last_name?: string;
    personal_info?: unknown;
}): Record<string, unknown> {
    const personalInfo =
        (values.personal_info as Record<string, unknown> | undefined) ?? {};
    return {
        ...personalInfo,
        first_name: values.first_name ?? "",
        last_name: values.last_name ?? "",
    };
}
