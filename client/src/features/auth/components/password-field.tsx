import { useState } from "react";
import type { AnyFieldApi } from "@tanstack/react-form";
import IconEye from "@tabler/icons-react/icons/IconEye";
import IconEyeOff from "@tabler/icons-react/icons/IconEyeOff";

import { Field, FieldError, FieldLabel, RequiredMark } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

type Props = {
    field: AnyFieldApi;
    label?: string;
    placeholder?: string;
    autoComplete?: string;
    showStrength?: boolean;
    /** Marks the label with the required asterisk (defaults to true — every current use is a required field). */
    required?: boolean;
};

export function PasswordField({
    field,
    label = t("auth.password.label"),
    placeholder = "••••••••",
    autoComplete = "new-password",
    showStrength = false,
    required = true,
}: Props) {
    const [visible, setVisible] = useState(false);
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

    return (
        <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>
                {label}
                {required && <RequiredMark />}
            </FieldLabel>
            <div className="relative">
                <Input
                    id={field.name}
                    name={field.name}
                    type={visible ? "text" : "password"}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder={placeholder}
                    dir="ltr"
                    autoComplete={autoComplete}
                    aria-required={required || undefined}
                    className="ps-7"
                />
                <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="absolute inset-e-1 top-1 hover:bg-transparent rounded-full"
                    tabIndex={-1}
                    onClick={() => setVisible((v) => !v)}
                >
                    {visible ? (
                        <IconEyeOff className="size-4" />
                    ) : (
                        <IconEye className="size-4" />
                    )}
                </Button>
            </div>
            {showStrength && (
                <div className="mt-2">
                    <PasswordStrengthInline password={field.state.value} />
                </div>
            )}
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}

function PasswordStrengthInline({ password }: { password: string }) {
    if (!password) return null;

    let score = 0;
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;
    if (password.length >= 8) score++;

    const levels = [
        {
            max: 1,
            label: t("auth.password.strengthWeak"),
            color: "bg-destructive",
        },
        {
            max: 2,
            label: t("auth.password.strengthFair"),
            color: "bg-orange-500",
        },
        {
            max: 3,
            label: t("auth.password.strengthGood"),
            color: "bg-yellow-500",
        },
        {
            max: 4,
            label: t("auth.password.strengthStrong"),
            color: "bg-primary",
        },
        {
            max: 5,
            label: t("auth.password.strengthVeryStrong"),
            color: "bg-emerald-500",
        },
    ];

    const level =
        levels.find((l) => score <= l.max) ?? levels[levels.length - 1];

    return (
        <div className="space-y-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                    className={`h-full rounded-full transition-all ${level.color}`}
                    style={{ width: `${(score / 5) * 100}%` }}
                />
            </div>
            <p className="text-xs text-muted-foreground">
                {t("auth.password.strength")}:{" "}
                <span className="font-medium">{level.label}</span>
            </p>
        </div>
    );
}
