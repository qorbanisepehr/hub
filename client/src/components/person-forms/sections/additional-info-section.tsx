import { useMemo } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { FormTextarea, FormTextField } from "@/components/forms/form-fields";
import { FormRepeater } from "@/components/forms/form-repeater";
import { PhysicalConditionFields } from "@/components/forms/physical-condition-fields";
import { zodFieldValidators } from "@/lib/validation-helpers";
import { useFormOptionsByGroup } from "@/features/form-options/hooks/use-form-options";
import {
    buildAdditionalInfoSchemas,
    fieldSchemas,
} from "@/components/person-forms/schemas/additional-info.schema";
import type { SectionFormApi } from "@/types/form-types";

import { YesNoWithDescription } from "./yes-no-with-description";
import { t } from "@/lib/i18n";

type SectionProps = {
    form: SectionFormApi;
    onPersist?: () => void;
};

export function AdditionalInfoSection({ form, onPersist }: SectionProps) {
    const { data: physicalConditionOptions } =
        useFormOptionsByGroup("physical_condition");
    const { data: disabilityTypeOptions } =
        useFormOptionsByGroup("disability_type");

    const optionsLoaded =
        physicalConditionOptions !== undefined &&
        disabilityTypeOptions !== undefined;

    const schemas = useMemo(() => {
        if (!optionsLoaded) return fieldSchemas;
        return buildAdditionalInfoSchemas({
            physical_condition: physicalConditionOptions,
            disability_type: disabilityTypeOptions,
        });
    }, [optionsLoaded, physicalConditionOptions, disabilityTypeOptions]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("questionnaire.steps.additional")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
                {/* ── Health ── */}
                <span className="text-sm font-medium">
                    {t("questionnaire.additional.healthTitle")}
                </span>

                <YesNoWithDescription
                    form={form}
                    booleanField="additional_info.has_chronic_disease"
                    descriptionField="additional_info.chronic_disease_description"
                    booleanLabel={t("questionnaire.additional.chronicDisease")}
                    descriptionLabel={t("questionnaire.additional.chronicDiseaseDescription")}
                />

                <YesNoWithDescription
                    form={form}
                    booleanField="additional_info.has_major_surgery"
                    descriptionField="additional_info.major_surgery_description"
                    booleanLabel={t("questionnaire.additional.majorSurgery")}
                    descriptionLabel={t("questionnaire.additional.majorSurgeryDescription")}
                />

                <YesNoWithDescription
                    form={form}
                    booleanField="additional_info.has_disability"
                    descriptionField="additional_info.disability_description"
                    booleanLabel={t("questionnaire.additional.disability")}
                    descriptionLabel={t("questionnaire.additional.disabilityDescription")}
                />

                <PhysicalConditionFields
                    form={form}
                    conditionField="additional_info.physical_condition"
                    typeField="additional_info.disability_type"
                />

                <Separator />

                {/* ── Background ── */}
                <span className="text-sm font-medium">{t("questionnaire.additional.backgroundTitle")}</span>

                <form.Field
                    name="additional_info.company_introduction_method"
                    validators={zodFieldValidators(
                        schemas.company_introduction_method,
                    )}
                >
                    {(field) => (
                        <FormTextarea
                            field={field}
                            label={t("questionnaire.fields.companyIntroductionMethod")}
                        />
                    )}
                </form.Field>

                <form.Field
                    name="additional_info.reason_for_joining"
                    validators={zodFieldValidators(schemas.reason_for_joining)}
                >
                    {(field) => (
                        <FormTextarea
                            field={field}
                            label={t("questionnaire.fields.reasonForJoining")}
                        />
                    )}
                </form.Field>

                <YesNoWithDescription
                    form={form}
                    booleanField="additional_info.has_criminal_record"
                    descriptionField="additional_info.criminal_record_description"
                    booleanLabel={t("questionnaire.additional.criminalRecord")}
                    descriptionLabel={t("questionnaire.additional.criminalRecordDescription")}
                />

                <Separator />

                {/* ── Conditions ── */}
                <span className="text-sm font-medium">{t("questionnaire.additional.conditionsTitle")}</span>

                <YesNoWithDescription
                    form={form}
                    booleanField="additional_info.can_travel"
                    descriptionField="additional_info.travel_description"
                    booleanLabel={t("questionnaire.additional.canTravel")}
                    descriptionLabel={t("questionnaire.additional.travelDescription")}
                />

                <form.Field
                    name="additional_info.hobbies"
                    validators={zodFieldValidators(schemas.hobbies)}
                >
                    {(field) => (
                        <FormTextarea
                            field={field}
                            label={t("questionnaire.fields.hobbies")}
                        />
                    )}
                </form.Field>

                <form.Field
                    name="additional_info.strengths_and_improvements"
                    validators={zodFieldValidators(
                        schemas.strengths_and_improvements,
                    )}
                >
                    {(field) => (
                        <FormTextarea
                            field={field}
                            label={t("questionnaire.fields.strengthsAndImprovements")}
                        />
                    )}
                </form.Field>

                <Separator />

                {/* ── References ── */}
                <form.Field name="additional_info.references">
                    {(field) => (
                        <FormRepeater
                            field={field}
                            label={t("questionnaire.additional.references")}
                            onPersist={onPersist}
                            columns={[
                                { key: "full_name", label: t("questionnaire.fields.firstName") },
                                { key: "relationship", label: t("questionnaire.fields.relationship") },
                                { key: "workplace_phone", label: t("questionnaire.fields.phone") },
                            ]}
                            getSummary={(item) => ({
                                full_name: item.full_name,
                                relationship: item.relationship,
                                workplace_phone: item.workplace_phone,
                            })}
                            renderItem={(index) => (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <form.Field
                                        name={`additional_info.references.${index}.full_name`}
                                        validators={zodFieldValidators(
                                            schemas.reference_item.shape
                                                .full_name,
                                        )}
                                    >
                                        {(f) => (
                                            <FormTextField
                                                field={f}
                                                label={t("questionnaire.fields.fullName")}
                                            />
                                        )}
                                    </form.Field>
                                    <form.Field
                                        name={`additional_info.references.${index}.relationship`}
                                        validators={zodFieldValidators(
                                            schemas.reference_item.shape
                                                .relationship,
                                        )}
                                    >
                                        {(f) => (
                                            <FormTextField
                                                field={f}
                                                label={t("questionnaire.fields.relationship")}
                                            />
                                        )}
                                    </form.Field>
                                    <form.Field
                                        name={`additional_info.references.${index}.workplace_phone`}
                                        validators={zodFieldValidators(
                                            schemas.reference_item.shape
                                                .workplace_phone,
                                        )}
                                    >
                                        {(f) => (
                                            <FormTextField
                                                field={f}
                                                label={t("questionnaire.fields.workplacePhone")}
                                                dir="ltr"
                                            />
                                        )}
                                    </form.Field>
                                </div>
                            )}
                        />
                    )}
                </form.Field>
            </CardContent>
        </Card>
    );
}
