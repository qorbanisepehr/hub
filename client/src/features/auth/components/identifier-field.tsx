import type { AnyFieldApi } from "@tanstack/react-form";

import { Field, FieldError, FieldLabel, RequiredMark } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { t } from "@/lib/i18n";

type Props = {
    field: AnyFieldApi;
    disabled?: boolean;
};

/** Login identifier field — always required. */
export function IdentifierField({ field, disabled }: Props) {
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

    return (
        <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>
                {t("auth.login.identifierLabel")}
                <RequiredMark />
            </FieldLabel>
            <Input
                id={field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                disabled={disabled}
                placeholder={t("auth.login.identifierPlaceholder")}
                dir="ltr"
                aria-required
            />
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}
