import { useSelector } from "@tanstack/react-form";

import { FormSelectField, FormTextField } from "@/components/forms/form-fields";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { t } from "@/lib/i18n";
import { RoleSearchSelect } from "@/features/rbac/components/role-search-select";
import { ROLE_TYPES } from "@/features/rbac/constants";
import { zodFieldValidators } from "@/lib/validation-helpers";
import { roleSchema, type RoleFormApi } from "./role-form-schema";

type BaseInfoCardProps = {
    form: RoleFormApi;
    excludeParentIds: number[];
};

export function RoleBaseInfoCard({
    form,
    excludeParentIds,
}: BaseInfoCardProps) {
    const parentId = useSelector(form.store, (state) => state.values.parent_id);

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{t("rbac.roleForm.baseInfoTitle")}</CardTitle>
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
                                    {field.state.value ? t("common.active") : t("common.inactive")}
                                </span>
                            </div>
                        )}
                    </form.Field>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <form.Field
                    name="type"
                    validators={zodFieldValidators(roleSchema.shape.type)}
                >
                    {(field) => (
                        <FormSelectField
                            field={field}
                            label={t("rbac.roleForm.typeLabel")}
                            options={Object.entries(ROLE_TYPES).map(
                                ([value, label]) => ({ value, label }),
                            )}
                        />
                    )}
                </form.Field>

                <form.Field
                    name="name"
                    validators={zodFieldValidators(roleSchema.shape.name)}
                >
                    {(field) => (
                        <FormTextField
                            field={field}
                            label={t("rbac.fields.systemName")}
                            placeholder={t("rbac.roleForm.systemNamePlaceholder")}
                            dir="ltr"
                        />
                    )}
                </form.Field>

                <form.Field
                    name="display_name"
                    validators={zodFieldValidators(
                        roleSchema.shape.display_name,
                    )}
                >
                    {(field) => (
                        <FormTextField
                            field={field}
                            label={t("rbac.fields.displayName")}
                            placeholder={t("rbac.roleForm.displayNamePlaceholder")}
                        />
                    )}
                </form.Field>

                <form.Field
                    name="description"
                    validators={zodFieldValidators(
                        roleSchema.shape.description,
                    )}
                >
                    {(field) => (
                        <FormTextField
                            field={field}
                            label={t("rbac.fields.description")}
                            placeholder={t("rbac.roleForm.descriptionPlaceholder")}
                        />
                    )}
                </form.Field>

                <form.Field name="parent_id">
                    {(field) => (
                        <Field>
                            <FieldLabel>{t("rbac.fields.parentRole")}</FieldLabel>
                            <RoleSearchSelect
                                value={field.state.value}
                                onChange={(role) => {
                                    field.handleChange(role?.id ?? null);
                                    if (!role) {
                                        form.setFieldValue(
                                            "inherits_permissions",
                                            false,
                                        );
                                    }
                                }}
                                placeholder={t("rbac.roleForm.parentRolePlaceholder")}
                                excludeIds={excludeParentIds}
                            />
                        </Field>
                    )}
                </form.Field>

                <form.Field name="inherits_permissions">
                    {(field) => (
                        <Field>
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id={field.name}
                                    checked={field.state.value}
                                    disabled={!parentId}
                                    onCheckedChange={(checked) =>
                                        field.handleChange(checked === true)
                                    }
                                />
                                <Label
                                    htmlFor={field.name}
                                    className="cursor-pointer"
                                >
                                    {t("rbac.roleForm.inheritPermissions")}
                                </Label>
                            </div>
                            <p className="text-xs text-muted-foreground ms-6">
                                {parentId
                                    ? t("rbac.roleForm.inheritHint")
                                    : t("rbac.roleForm.noParentHint")}
                            </p>
                        </Field>
                    )}
                </form.Field>
            </CardContent>
        </Card>
    );
}
