import { useForm, useStore } from "@tanstack/react-form";
import { z } from "zod";
import IconChecks from "@tabler/icons-react/icons/IconChecks";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { ErrorBanner } from "@/components/layout/error-banner";
import { UnsavedChangesDialog } from "@/components/layout/unsaved-changes-dialog";
import { t } from "@/lib/i18n";
import { PasswordField } from "@/features/auth/components/password-field";
import { FormTextField } from "@/components/forms/form-fields";

const baseUserSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, t("rbac.validation.nameRequired"))
        .max(255, t("rbac.validation.maxChars255")),
    email: z
        .string()
        .trim()
        .min(1, t("rbac.validation.emailRequired"))
        .email(t("rbac.validation.emailInvalid")),
    phone: z
        .string()
        .trim()
        .max(20, t("rbac.validation.maxChars20"))
        .or(z.literal("")),
    username: z
        .string()
        .trim()
        .max(100, t("rbac.validation.maxChars100"))
        .or(z.literal("")),
    is_active: z.boolean(),
    password: z
        .string()
        .min(8, t("rbac.validation.minChars8"))
        .or(z.literal(""))
        .or(z.undefined()),
    password_confirmation: z.string().or(z.literal("")).or(z.undefined()),
});

export const userSchema = baseUserSchema.refine(
    (data) =>
        data.password === "" ||
        data.password === data.password_confirmation,
    {
        message: t("rbac.validation.passwordMismatch"),
        path: ["password_confirmation"],
    },
);

export const createUserSchema = baseUserSchema
    .refine((data) => data.password !== "" && data.password !== undefined, {
        message: t("rbac.validation.passwordRequired"),
        path: ["password"],
    })
    .refine(
        (data) =>
            data.password === "" ||
            data.password === data.password_confirmation,
        {
            message: t("rbac.validation.passwordMismatch"),
            path: ["password_confirmation"],
        },
    );

export type UserFormValues = z.infer<typeof userSchema>;

interface UserFormProps {
    defaultValues?: Partial<UserFormValues>;
    onSubmit: (values: UserFormValues) => void;
    isPending?: boolean;
    error?: string | null;
    submitLabel?: string;
    title?: string;
    description?: string;
    showPasswordField?: boolean;
    passwordRequired?: boolean;
    passwordSectionLabel?: string;
    passwordSectionDescription?: string;
}

export function UserForm({
    defaultValues,
    onSubmit,
    isPending = false,
    error = null,
    submitLabel = t("common.save"),
    title = t("rbac.users.identityTitle"),
    description = t("rbac.users.identityDescription"),
    showPasswordField = true,
    passwordRequired = false,
    passwordSectionLabel = t("rbac.userForm.passwordLabel"),
    passwordSectionDescription,
}: UserFormProps) {
    const form = useForm({
        defaultValues: {
            name: "",
            email: "",
            phone: "",
            username: "",
            is_active: true,
            password: "",
            password_confirmation: "",
            ...defaultValues,
        } as UserFormValues,
        validators: {
            onSubmit: passwordRequired ? createUserSchema : userSchema,
        },
        onSubmit: async ({ value }) => {
            onSubmit(value);
        },
    });

    const isDirty = useStore(form.store, (state) => state.isDirty);

    return (
        <Card>
            <UnsavedChangesDialog isDirty={isDirty} isSubmitting={isPending} />
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>{title}</CardTitle>
                        <CardDescription>{description}</CardDescription>
                    </div>
                    <form.Field name="is_active">
                        {(field) => (
                            <div className="flex items-center gap-2">
                                <Switch
                                    size="sm"
                                    checked={field.state.value}
                                    onCheckedChange={(checked) =>
                                        field.handleChange(checked)
                                    }
                                />
                                <span className="text-xs text-muted-foreground">
                                    {field.state.value
                                        ? t("common.active")
                                        : t("common.inactive")}
                                </span>
                            </div>
                        )}
                    </form.Field>
                </div>
            </CardHeader>
            <CardContent>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        form.handleSubmit();
                    }}
                >
                    {error && <ErrorBanner message={error} />}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <form.Field
                            name="name"
                            validators={{
                                onBlur: z
                                    .string()
                                    .min(1, t("rbac.validation.nameRequired"))
                                    .max(255, t("rbac.validation.maxChars255")),
                            }}
                        >
                            {(field) => (
                                <FormTextField
                                    field={field}
                                    label={t("rbac.fields.name")}
                                    placeholder={t("rbac.userForm.namePlaceholder")}
                                />
                            )}
                        </form.Field>

                        <form.Field
                            name="email"
                            validators={{
                                onBlur: z
                                    .string()
                                    .min(1, t("rbac.validation.emailRequired"))
                                    .email(t("rbac.validation.emailInvalid")),
                            }}
                        >
                            {(field) => (
                                <FormTextField
                                    field={field}
                                    label={t("rbac.fields.email")}
                                    placeholder={t("rbac.userForm.emailPlaceholder")}
                                    dir="ltr"
                                />
                            )}
                        </form.Field>

                        <form.Field
                            name="phone"
                            validators={{
                                onBlur: z
                                    .string()
                                    .max(20, t("rbac.validation.maxChars20")),
                            }}
                        >
                            {(field) => (
                                <FormTextField
                                    field={field}
                                    label={t("rbac.fields.phone")}
                                    placeholder={t("rbac.userForm.phonePlaceholder")}
                                    dir="ltr"
                                />
                            )}
                        </form.Field>

                        <form.Field
                            name="username"
                            validators={{
                                onBlur: z
                                    .string()
                                    .max(100, t("rbac.validation.maxChars100")),
                            }}
                        >
                            {(field) => (
                                <FormTextField
                                    field={field}
                                    label={t("rbac.fields.username")}
                                    placeholder={t("rbac.userForm.usernamePlaceholder")}
                                    dir="ltr"
                                />
                            )}
                        </form.Field>
                    </div>

                    {showPasswordField && (
                        <div className="mt-8">
                            <h3 className="text-base font-medium mb-4">
                                {passwordSectionLabel}
                            </h3>
                            {passwordSectionDescription && (
                                <p className="text-sm text-muted-foreground mb-4">
                                    {passwordSectionDescription}
                                </p>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <form.Field name="password">
                                    {(field) => (
                                        <PasswordField
                                            field={field}
                                            label={t("rbac.userForm.passwordLabel")}
                                            placeholder={t("rbac.validation.minChars8")}
                                            autoComplete="new-password"
                                        />
                                    )}
                                </form.Field>

                                <form.Field name="password_confirmation">
                                    {(field) => (
                                        <PasswordField
                                            field={field}
                                            label={t("rbac.userForm.passwordConfirmLabel")}
                                            placeholder={t("rbac.userForm.passwordConfirmLabel")}
                                            autoComplete="new-password"
                                        />
                                    )}
                                </form.Field>
                            </div>
                        </div>
                    )}

                    <div className="mt-8 flex items-center gap-3">
                        <Button type="submit" disabled={isPending || !isDirty}>
                            {isPending ? (
                                <>
                                    <IconLoader2 className="size-4 animate-spin" />
                                    {t("rbac.userForm.saving")}
                                </>
                            ) : (
                                <>
                                    <IconChecks className="size-4" />
                                    {submitLabel}
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
