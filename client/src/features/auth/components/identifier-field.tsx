import type { AnyFieldApi } from "@tanstack/react-form";

import { Field, FieldError, FieldLabel, RequiredMark } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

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
                ایمیل، موبایل یا نام کاربری
                <RequiredMark />
            </FieldLabel>
            <Input
                id={field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                disabled={disabled}
                placeholder="m@example.com"
                dir="ltr"
                aria-required
            />
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}
