import type { AnyFieldApi } from "@tanstack/react-form";

import { Field, FieldError, FieldLabel, RequiredMark } from "@/components/ui/field";
import { t } from "@/lib/i18n";
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from "@/components/ui/input-otp";

/**
 * Login OTP code field — always required, so the label carries the required
 * marker and the OTP group announces aria-required.
 */
type Props = {
    field: AnyFieldApi;
};

export function CodeField({ field }: Props) {
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

    return (
        <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>
                {t("auth.login.otpCodeLabel")}
                <RequiredMark />
            </FieldLabel>
            <div className="flex justify-center">
                <InputOTP
                    maxLength={6}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(val) => field.handleChange(val)}
                    dir="ltr"
                    aria-required
                    autoFocus
                >
                    <InputOTPGroup dir="ltr">
                        <InputOTPSlot index={0} />
                        <InputOTPSlot index={1} />
                        <InputOTPSlot index={2} />
                        <InputOTPSlot index={3} />
                        <InputOTPSlot index={4} />
                        <InputOTPSlot index={5} />
                    </InputOTPGroup>
                </InputOTP>
            </div>
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}
