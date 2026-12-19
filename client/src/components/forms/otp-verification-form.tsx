import { useEffect, useRef } from "react";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconSend from "@tabler/icons-react/icons/IconSend";
import IconCheck from "@tabler/icons-react/icons/IconCheck";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from "@/components/ui/input-otp";
import { ErrorBanner } from "@/components/layout/error-banner";
import { useOtpVerification } from "@/hooks/use-otp-verification";
import type {
    OtpSendPayload,
    OtpVerifyPayload,
} from "@/hooks/use-otp-verification";
import { t } from "@/lib/i18n";

type OtpVerificationFormProps = {
    sendOtp: () => Promise<{ data?: OtpSendPayload }>;
    verifyOtp: (otp: string) => Promise<{ data: OtpVerifyPayload }>;
    onVerified?: (data: OtpVerifyPayload) => void;
    label?: string;
    description?: string;
    cooldownSeconds?: number;
    otpLength?: number;
    initialCountdown?: number;
    autoSend?: boolean;
    className?: string;
};

export function OtpVerificationForm({
    sendOtp,
    verifyOtp,
    onVerified,
    label = t("access.otpLabel"),
    description,
    cooldownSeconds = 120,
    otpLength = 6,
    initialCountdown,
    autoSend = false,
    className,
}: OtpVerificationFormProps) {
    const {
        otp,
        setOtp,
        isSending,
        isVerifying,
        error,
        countdown,
        sendOtp: handleSend,
        verifyOtp: handleVerify,
    } = useOtpVerification({
        sendOtp,
        verifyOtp,
        onVerified,
        cooldownSeconds,
        otpLength,
        initialCountdown,
    });

    const autoSendStarted = useRef(false);

    useEffect(() => {
        // Auto-send at most once: the ref guard keeps this from re-firing on
        // later identity churn of the deps (handleSend, a late autoSend).
        if (autoSend && !autoSendStarted.current) {
            autoSendStarted.current = true;
            void handleSend();
        }
    }, [autoSend, handleSend]);

    return (
        <div className={className}>
            {description && (
                <p className="text-sm text-muted-foreground mb-4">
                    {description}
                </p>
            )}

            {error && <ErrorBanner message={error} className="mb-4" />}

            <Field>
                <FieldLabel>{label}</FieldLabel>
                <div dir="ltr">
                    <InputOTP
                        maxLength={otpLength}
                        value={otp}
                        onChange={(v) => setOtp(v)}
                        dir="ltr"
                        containerClassName="justify-around"
                        autoFocus
                    >
                        {Array.from({ length: otpLength }, (_, i) => (
                            <InputOTPGroup dir="ltr" key={i}>
                                <InputOTPSlot
                                    index={i}
                                    className="rounded-lg border first:rounded-lg first:border last:rounded-lg"
                                />
                            </InputOTPGroup>
                        ))}
                    </InputOTP>
                </div>
            </Field>

            <div className="flex gap-2 mt-4">
                <Button
                    type="button"
                    variant="outline"
                    onClick={handleSend}
                    disabled={isSending || countdown > 0}
                    className="flex-1"
                >
                    {isSending ? (
                        <IconLoader2 className="size-4 animate-spin ms-2" />
                    ) : (
                        <IconSend className="size-4 ms-2" />
                    )}
                    {countdown > 0
                        ? t("forms.secondsUnit", {
                              n: countdown.toLocaleString("fa-IR"),
                          })
                        : t("forms.sendCode")}
                </Button>

                <Button
                    type="button"
                    onClick={handleVerify}
                    disabled={isVerifying || otp.length !== otpLength}
                >
                    {isVerifying ? (
                        <IconLoader2 className="size-4 animate-spin ms-2" />
                    ) : (
                        <IconCheck className="size-4 ms-2" />
                    )}
                    {t("common.confirm")}
                </Button>
            </div>
        </div>
    );
}
