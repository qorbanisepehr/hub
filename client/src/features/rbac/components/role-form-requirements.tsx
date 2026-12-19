import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormCountField, FormTextarea } from "@/components/forms/form-fields";
import { FormOptionMultiComboboxField } from "@/components/forms/form-option-fields";
import {
    CommaSeparatedField,
    NullableSelectField,
    optionalSelectValidator,
    minExperienceYearsValidator,
    fieldsOfStudyValidator,
    roleSchema,
    type RoleFormApi,
} from "./role-form-schema";
import { t } from "@/lib/i18n";
import { EDUCATION_LEVELS } from "@/features/rbac/constants";
import { EDUCATION_LEVELS_KEYS } from "@/features/rbac/constants";
import { zodFieldValidators } from "@/lib/validation-helpers";

type RequirementsCardProps = {
    form: RoleFormApi;
};

export function RoleRequirementsCard({ form }: RequirementsCardProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">{t("rbac.requirements.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <form.Field
                        name="requirements.min_education"
                        validators={zodFieldValidators(
                            optionalSelectValidator(EDUCATION_LEVELS_KEYS),
                        )}
                    >
                        {(f) => (
                            <NullableSelectField
                                field={f}
                                label={t("rbac.requirements.minEducation")}
                                placeholder={t("rbac.requirements.unset")}
                                options={Object.entries(
                                    EDUCATION_LEVELS,
                                ).map(([value, label]) => ({
                                    value,
                                    label,
                                }))}
                            />
                        )}
                    </form.Field>
                    <form.Field
                        name="requirements.min_related_experience_years"
                        validators={zodFieldValidators(
                            minExperienceYearsValidator,
                        )}
                    >
                        {(f) => (
                            <FormCountField
                                field={f}
                                label={t("rbac.requirements.minRelatedYears")}
                                min={0}
                                max={50}
                            />
                        )}
                    </form.Field>
                    <form.Field
                        name="requirements.min_unrelated_experience_years"
                        validators={zodFieldValidators(
                            minExperienceYearsValidator,
                        )}
                    >
                        {(f) => (
                            <FormCountField
                                field={f}
                                label={t("rbac.requirements.minUnrelatedYears")}
                                min={0}
                                max={50}
                            />
                        )}
                    </form.Field>
                </div>

                <form.Field
                    name="requirements.fields_of_study"
                    validators={zodFieldValidators(fieldsOfStudyValidator)}
                >
                    {(f) => (
                        <FormOptionMultiComboboxField
                            field={f}
                            label={t("rbac.requirements.fieldOfStudy")}
                            group="field_of_study"
                            placeholder={t("rbac.requirements.fieldOfStudyPlaceholder")}
                        />
                    )}
                </form.Field>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <form.Field
                        name="requirements.required_skills"
                        validators={zodFieldValidators(
                            roleSchema.shape.requirements.shape
                                .required_skills,
                        )}
                    >
                        {(f) => (
                            <CommaSeparatedField
                                field={f}
                                label={t("rbac.requirements.requiredSkills")}
                                placeholder={t("rbac.requirements.skillsPlaceholder")}
                            />
                        )}
                    </form.Field>
                    <form.Field
                        name="requirements.preferred_skills"
                        validators={zodFieldValidators(
                            roleSchema.shape.requirements.shape
                                .preferred_skills,
                        )}
                    >
                        {(f) => (
                            <CommaSeparatedField
                                field={f}
                                label={t("rbac.requirements.preferredSkills")}
                                placeholder={t("rbac.requirements.skillsPlaceholder")}
                            />
                        )}
                    </form.Field>
                    <form.Field
                        name="requirements.certifications"
                        validators={zodFieldValidators(
                            roleSchema.shape.requirements.shape
                                .certifications,
                        )}
                    >
                        {(f) => (
                            <CommaSeparatedField
                                field={f}
                                label={t("rbac.requirements.certifications")}
                                placeholder={t("rbac.requirements.certificationsPlaceholder")}
                            />
                        )}
                    </form.Field>
                </div>

                <form.Field
                    name="requirements.description"
                    validators={zodFieldValidators(
                        roleSchema.shape.requirements.shape.description,
                    )}
                >
                    {(f) => (
                        <FormTextarea
                            field={f}
                            label={t("rbac.fields.description")}
                            placeholder={t("rbac.requirements.descriptionPlaceholder")}
                        />
                    )}
                </form.Field>
            </CardContent>
        </Card>
    );
}