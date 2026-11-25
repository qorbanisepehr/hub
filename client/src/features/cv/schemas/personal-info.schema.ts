import { z } from "zod";

import {
    birthCertificateNumber,
    getAge,
    idNumber,
} from "@/lib/field-rules";
import {
    optionEnum,
    placeEnum,
    type OptionSource,
    type PlaceOption,
} from "@/features/form-options/schema";
import { t } from "@/lib/i18n";
import { requiredText, text } from "@/lib/zod-primitives";
import { GENDER_MALE } from "@/components/person-forms/schemas/personal-info.schema";

export type PersonalInfoOptions = {
    gender: OptionSource[];
    marital_status: OptionSource[];
    military_status: OptionSource[];
    /** Active `province` group options for combined place validation. */
    province: PlaceOption[];
    /** Active `city` group options; the city label plus parent province label. */
    birth_place: PlaceOption[];
};

export const requiredString = requiredText(t("cv.validation.required"));

export function buildPersonalInfoSchemas(options: PersonalInfoOptions) {
    const gender = optionEnum(options.gender, t("cv.validation.genderRequired"));
    const maritalStatus = optionEnum(
        options.marital_status,
        t("cv.validation.maritalStatusRequired"),
    );
    const militaryStatusValue = optionEnum(
        options.military_status,
        t("cv.validation.militaryStatusValueRequired"),
    );
    const birthPlace = placeEnum(
        options.province,
        options.birth_place,
        t("cv.validation.birthPlaceRequired"),
    );

    const militaryStatusSchema = z
        .object({
            status: militaryStatusValue,
            organization: text(100),
            from: text(30),
            to: text(30),
            reason: text(255),
        });

    const personalInfoFieldSchema = z
        .object({
            gender,
            birth_date: requiredString,
            birth_place: birthPlace,
            birth_certificate_number: birthCertificateNumber(),
            marital_status: maritalStatus,
            military_status: militaryStatusSchema.optional(),
            id_number: idNumber(),
        })
        .superRefine((data, ctx) => {
            if (data.gender === GENDER_MALE && !data.military_status) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: t("cv.validation.militaryStatusRequired"),
                    path: ["military_status"],
                });
            }
        });

    const fieldSchemas = {
        first_name: requiredText(t("cv.validation.firstNameRequired"), 100),
        last_name: requiredText(t("cv.validation.lastNameRequired"), 100),
        gender,
        birth_date: requiredText(t("cv.validation.birthDateRequired")).refine(
            (val) => {
                if (!val) return true;
                return getAge(val) >= 18;
            },
            t("cv.validation.minAge18"),
        ),
        marital_status: maritalStatus,
        id_number: idNumber(),
        birth_place: birthPlace,
        birth_certificate_number: birthCertificateNumber(),
        military_status: militaryStatusSchema,
    } as const;

    return { personalInfoFieldSchema, militaryStatusSchema, fieldSchemas };
}

export type PersonalInfoSchemas = ReturnType<typeof buildPersonalInfoSchemas>;

export type PersonalInfoFormData = z.infer<
    ReturnType<typeof buildPersonalInfoSchemas>["personalInfoFieldSchema"]
>;
