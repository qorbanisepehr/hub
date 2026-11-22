import { z } from "zod";

import {
    mobile,
    optionalEmail,
    optionalLandline,
    optionalMobileOrLandline,
    optionalPostalCode,
} from "@/lib/field-rules";
import { t } from "@/lib/i18n";
import { text } from "@/lib/zod-primitives";

export const addressSchema = z.object({
    // The CV form collects a slim address (province/city/neighborhood/postal),
    // so this schema mirrors the "simple" AddressForm rather than the full one.
    postal_code: optionalPostalCode(),
    province: text(50, t("cv.validation.maxChars50")),
    city: text(50, t("cv.validation.maxChars50")),
    neighborhood: text(100, t("cv.validation.maxChars100")),
});

export type AddressFormData = z.infer<typeof addressSchema>;

export const contactInfoFieldSchema = z.object({
    phone: optionalLandline(),
    emergency_phone: optionalMobileOrLandline(),
    address: addressSchema.optional(),
});

export type ContactInfoFormData = z.infer<typeof contactInfoFieldSchema>;

export const fieldSchemas = {
    // Email stays optional on a CV: empty is valid, a non-empty value must be
    // a well-formed email (and later OTP-verified before submit).
    email: optionalEmail(),
    mobile: mobile(),
    phone: optionalLandline(),
    emergency_phone: optionalMobileOrLandline(),
    address: z.object({}),
} as const;
