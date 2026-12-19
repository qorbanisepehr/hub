import { useForm, useStore } from "@tanstack/react-form";
import { t } from "@/lib/i18n";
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
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { DatePicker } from "@/components/ui/date-picker";
import {
    employmentLabels,
    statusLabels,
} from "@/features/employees/constants";
import { Link } from "@tanstack/react-router";
import { FormTextField, FormSelectField } from "@/components/forms/form-fields";
import { ErrorBanner } from "@/components/layout/error-banner";
import { UnsavedChangesDialog } from "@/components/layout/unsaved-changes-dialog";
import { UserSearchSelect } from "@/features/rbac/components/user-search-select";
import { useFormOptionsByGroup } from "@/features/form-options/hooks/use-form-options";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const employeeSchema = z.object({
    personnel_code: z
        .string()
        .trim()
        .min(1, t("employees.validation.personnelCodeRequired"))
        .max(50, t("employees.validation.maxChars50")),
    first_name: z
        .string()
        .trim()
        .min(1, t("employees.validation.firstNameRequired"))
        .max(255, t("employees.validation.maxChars255")),
    last_name: z
        .string()
        .trim()
        .min(1, t("employees.validation.lastNameRequired"))
        .max(255, t("employees.validation.maxChars255")),
    gender: z.string().trim().min(1, t("employees.validation.genderRequired")),
    employment_type: z
        .enum(["official", "contractual", "project-based"], {
            message: t("employees.validation.employmentTypeInvalid"),
        })
        .or(z.literal("")),
    hire_date: z
        .string()
        .regex(dateRegex, t("employees.validation.invalidDate"))
        .or(z.literal("")),
    employment_status: z
        .enum(["active", "inactive", "suspended"], {
            message: t("employees.validation.employmentStatusInvalid"),
        })
        .or(z.literal("")),
    user_id: z.number().nullable().or(z.undefined()),
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;

type Props = {
    defaultValues?: Partial<EmployeeFormValues>;
    onSubmit: (values: EmployeeFormValues) => void;
    isPending?: boolean;
    error?: string | null;
    submitLabel?: string;
};

export function EmployeeForm({
    defaultValues,
    onSubmit,
    isPending,
    error,
    submitLabel = t("employees.form.submit"),
}: Props) {
    const genderOptions = useFormOptionsByGroup("gender");
    const genderSelectOptions = (genderOptions.data ?? []).map((option) => ({
        value: option.value,
        label: option.label,
    }));

    const form = useForm({
        defaultValues: {
            personnel_code: "",
            first_name: "",
            last_name: "",
            gender: "",
            employment_type: "",
            hire_date: "",
            employment_status: "",
            user_id: null,
            ...defaultValues,
        } as EmployeeFormValues,
        validators: {
            onSubmit: employeeSchema,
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
                <CardTitle>{t("employees.form.basicInfo")}</CardTitle>
                <CardDescription>
                    {t("employees.form.basicInfoHint")}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        form.handleSubmit();
                    }}
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <form.Field
                            name="personnel_code"
                            validators={{
                                onBlur: z
                                    .string()
                                    .min(1, t("employees.validation.personnelCodeRequired"))
                                    .max(50, t("employees.validation.maxChars50")),
                            }}
                        >
                            {(field) => (
                                <FormTextField
                                    field={field}
                                    label={t("employees.fields.personnelCode")}
                                    placeholder={t("employees.form.personnelCodePlaceholder")}
                                    dir="ltr"
                                    required
                                />
                            )}
                        </form.Field>

                        <form.Field
                            name="first_name"
                            validators={{
                                onBlur: z
                                    .string()
                                    .min(1, t("employees.validation.firstNameRequired"))
                                    .max(255, t("employees.validation.maxChars255")),
                            }}
                        >
                            {(field) => (
                                <FormTextField
                                    field={field}
                                    label={t("employees.fields.firstName")}
                                    placeholder={t("employees.form.firstNamePlaceholder")}
                                    required
                                />
                            )}
                        </form.Field>

                        <form.Field
                            name="last_name"
                            validators={{
                                onBlur: z
                                    .string()
                                    .min(1, t("employees.validation.lastNameRequired"))
                                    .max(255, t("employees.validation.maxChars255")),
                            }}
                        >
                            {(field) => (
                                <FormTextField
                                    field={field}
                                    label={t("employees.fields.lastName")}
                                    placeholder={t("employees.form.lastNamePlaceholder")}
                                    required
                                />
                            )}
                        </form.Field>

                        <form.Field
                            name="gender"
                            validators={{
                                onBlur: z
                                    .string()
                                    .min(1, t("employees.validation.genderRequired")),
                            }}
                        >
                            {(field) => (
                                <FormSelectField
                                    field={field}
                                    label={t("employees.fields.gender")}
                                    options={genderSelectOptions}
                                    required
                                />
                            )}
                        </form.Field>

                        <form.Field
                            name="employment_type"
                            validators={{
                                onBlur: z
                                    .enum(
                                        [
                                            "official",
                                            "contractual",
                                            "project-based",
                                        ],
                                        {
                                            message: t("employees.validation.employmentTypeInvalid"),
                                        },
                                    )
                                    .or(z.literal("")),
                            }}
                        >
                            {(field) => (
                                <FormSelectField
                                    field={field}
                                    label={t("employees.fields.employmentType")}
                                    options={Object.entries(employmentLabels).map(
                                        ([value, label]) => ({
                                            value,
                                            label,
                                        }),
                                    )}
                                />
                            )}
                        </form.Field>

                        <form.Field
                            name="hire_date"
                            validators={{
                                onBlur: z
                                    .string()
                                    .regex(
                                        dateRegex,
                                        t("employees.validation.invalidDate"),
                                    )
                                    .or(z.literal("")),
                            }}
                        >
                            {(field) => {
                                const isInvalid =
                                    field.state.meta.isTouched &&
                                    !field.state.meta.isValid;
                                return (
                                    <Field data-invalid={isInvalid}>
                                        <FieldLabel htmlFor={field.name}>
                                            {t("employees.fields.hireDate")}
                                        </FieldLabel>
                                        <DatePicker
                                            value={field.state.value}
                                            onChange={(val) =>
                                                field.handleChange(val)
                                            }
                                            placeholder={t("employees.fields.hireDate")}
                                        />
                                        {isInvalid && (
                                            <FieldError
                                                errors={
                                                    field.state.meta.errors
                                                }
                                            />
                                        )}
                                    </Field>
                                );
                            }}
                        </form.Field>

                        <form.Field
                            name="employment_status"
                            validators={{
                                onBlur: z
                                    .enum(
                                        ["active", "inactive", "suspended"],
                                        {
                                            message:
                                                t("employees.validation.employmentStatusInvalid"),
                                        },
                                    )
                                    .or(z.literal("")),
                            }}
                        >
                            {(field) => (
                                <FormSelectField
                                    field={field}
                                    label={t("employees.fields.employmentStatus")}
                                    options={Object.entries(statusLabels).map(
                                        ([value, label]) => ({
                                            value,
                                            label,
                                        }),
                                    )}
                                />
                            )}
                        </form.Field>
                    </div>

                    <div className="mt-8">
                        <h3 className="text-base font-medium mb-4">
                            {t("employees.form.linkedUserTitle")}
                        </h3>
                        <p className="text-sm text-muted-foreground mb-4">
                            {t("employees.form.linkedUserHint")}
                        </p>
                        <form.Field name="user_id">
                            {(field) => {
                                return (
                                    <Field>
                                        <FieldLabel>{t("employees.form.user")}</FieldLabel>
                                        <UserSearchSelect
                                            value={
                                                typeof field.state.value ===
                                                "number"
                                                    ? field.state.value
                                                    : null
                                            }
                                            onChange={(user) =>
                                                field.handleChange(
                                                    user?.id ?? null,
                                                )
                                            }
                                            placeholder={t("employees.form.userPlaceholder")}
                                            hasEmployee={false}
                                        />
                                    </Field>
                                );
                            }}
                        </form.Field>
                    </div>

                    {error && <ErrorBanner message={error} />}

                    <div className="mt-8 flex items-center gap-3">
                        <Button type="submit" disabled={isPending || !isDirty}>
                            {isPending ? (
                                <>
                                    <IconLoader2 className="size-4 animate-spin" />
                                    {t("employees.form.submitting")}
                                </>
                            ) : (
                                <>
                                    <IconChecks className="size-4" />
                                    {submitLabel}
                                </>
                            )}
                        </Button>
                        <Button
                            variant="outline"
                            nativeButton={false}
                            render={<Link to=".." />}
                        >
                            {t("common.cancel")}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
