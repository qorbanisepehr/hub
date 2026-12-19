import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormTextField } from "@/components/forms/form-fields";
import { FormMobileNumberField, FormPhoneField } from "@/components/forms/form-number-fields";
import { AddressForm } from "@/components/forms/address-form";
import { OtpVerifiedInput } from "@/components/forms/otp-verified-input";
import type { SectionFormApi } from "@/types/form-types";
import { getApiError } from "@/lib/error-utils";
import type {
    OtpSendPayload,
    OtpVerifyPayload,
} from "@/hooks/use-otp-verification";
import { t } from "@/lib/i18n";
import { zodFieldValidators } from "@/lib/validation-helpers";
import { fieldSchemas } from "@/components/person-forms/schemas/contact-info.schema";

/**
 * OTP verification wiring injected by features that gate email/mobile behind
 * OTP (questionnaire + cv). Features that persist plain fields (employee)
 * omit the bundle entirely and render plain text inputs.
 */
export type ContactOtpConfig = {
    uuid: string;
    emailVerified: boolean;
    mobileVerified: boolean;
    /** Query-key factory for the entity detail, used for invalidation. */
    detailKey: (uuid: string) => readonly unknown[];
    sendEmailOtp: (
        uuid: string,
        value: string,
    ) => Promise<{ data?: OtpSendPayload }>;
    sendMobileOtp: (
        uuid: string,
        value: string,
    ) => Promise<{ data?: OtpSendPayload }>;
    verifyEmailOtp: (
        uuid: string,
        otp: string,
    ) => Promise<{ data: OtpVerifyPayload }>;
    verifyMobileOtp: (
        uuid: string,
        otp: string,
    ) => Promise<{ data: OtpVerifyPayload }>;
};

type ContactValidators = ReturnType<typeof zodFieldValidators>;

type ContactInfoSectionProps = {
    form: SectionFormApi;
    emailLabel?: string;
    emailValidators: ContactValidators;
    mobileValidators: ContactValidators;
    /** When provided email/mobile render OTP verification; otherwise plain text fields. */
    otp?: ContactOtpConfig;
    addressMode?: "full" | "simple";
};

function ContactOtpField({
    form,
    uuid,
    fieldName,
    label,
    validators,
    isVerified,
    detailKey,
    sendOtp,
    verifyOtp,
    placeholder,
    successMessage,
}: {
    form: SectionFormApi;
    uuid: string;
    fieldName: "email" | "mobile";
    label: string;
    validators: ContactValidators;
    isVerified: boolean;
    detailKey: (uuid: string) => readonly unknown[];
    sendOtp: (uuid: string, value: string) => Promise<{ data?: OtpSendPayload }>;
    verifyOtp: (
        uuid: string,
        otp: string,
    ) => Promise<{ data: OtpVerifyPayload }>;
    placeholder: string;
    successMessage: string;
}) {
    const queryClient = useQueryClient();

    const invalidate = () =>
        queryClient.invalidateQueries({ queryKey: detailKey(uuid) });

    const sendOtpMutation = useMutation({
        mutationFn: (value: string) => sendOtp(uuid, value),
        onError: (err) => toast.error(getApiError(err)),
    });

    const verifyOtpMutation = useMutation({
        mutationFn: (otpCode: string) => verifyOtp(uuid, otpCode),
        onSuccess: () => {
            invalidate();
            toast.success(successMessage);
        },
        onError: (err) => toast.error(getApiError(err)),
    });

    return (
        <form.Field name={fieldName} validators={validators}>
            {(field) => (
                <OtpVerifiedInput
                    label={label}
                    sourceField={field}
                    placeholder={placeholder}
                    isVerified={isVerified}
                    sendOtp={(value) => sendOtpMutation.mutateAsync(value)}
                    verifyOtp={(otpCode) =>
                        verifyOtpMutation.mutateAsync(otpCode)
                    }
                    onVerifiedChange={invalidate}
                />
            )}
        </form.Field>
    );
}

export function ContactInfoSection({
    form,
    emailLabel = t("forms.email"),
    emailValidators,
    mobileValidators,
    otp,
    addressMode = "full",
}: ContactInfoSectionProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("forms.contactTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {otp ? (
                    <>
                        <ContactOtpField
                            form={form}
                            uuid={otp.uuid}
                            fieldName="email"
                            label={emailLabel}
                            validators={emailValidators}
                            isVerified={otp.emailVerified}
                            detailKey={otp.detailKey}
                            sendOtp={otp.sendEmailOtp}
                            verifyOtp={otp.verifyEmailOtp}
                            placeholder={t("forms.emailPlaceholder")}
                            successMessage={t("forms.emailVerified")}
                        />
                        <ContactOtpField
                            form={form}
                            uuid={otp.uuid}
                            fieldName="mobile"
                            label={t("forms.mobile")}
                            validators={mobileValidators}
                            isVerified={otp.mobileVerified}
                            detailKey={otp.detailKey}
                            sendOtp={otp.sendMobileOtp}
                            verifyOtp={otp.verifyMobileOtp}
                            placeholder={t("forms.mobilePlaceholder")}
                            successMessage={t("forms.mobileVerified")}
                        />
                    </>
                ) : (
                    <>
                        <form.Field
                            name="email"
                            validators={emailValidators}
                        >
                            {(field) => (
                                <FormTextField
                                    field={field}
                                    label={emailLabel}
                                    placeholder={t("forms.emailPlaceholder")}
                                    dir="ltr"
                                />
                            )}
                        </form.Field>

                        <form.Field
                            name="mobile"
                            validators={mobileValidators}
                        >
                            {(field) => (
                                <FormMobileNumberField
                                    field={field}
                                    label={t("forms.mobile")}
                                />
                            )}
                        </form.Field>
                    </>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <form.Field
                        name="contact_info.phone"
                        validators={zodFieldValidators(fieldSchemas.phone)}
                    >
                        {(field) => (
                            <FormPhoneField
                                field={field}
                                label={t("forms.landlinePhone")}
                            />
                        )}
                    </form.Field>
                    <form.Field
                        name="contact_info.emergency_phone"
                        validators={zodFieldValidators(
                            fieldSchemas.emergency_phone,
                        )}
                    >
                        {(field) => (
                            <FormPhoneField
                                field={field}
                                label={t("forms.emergencyPhone")}
                            />
                        )}
                    </form.Field>
                </div>

                <div>
                    <span className="text-sm font-medium mb-3 block">
                        {t("forms.address")}
                    </span>
                    <AddressForm
                        form={form}
                        prefix="contact_info.address"
                        mode={addressMode}
                    />
                </div>
            </CardContent>
        </Card>
    );
}