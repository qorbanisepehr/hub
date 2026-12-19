import { useSelector } from "@tanstack/react-form";
import { useEffect, useMemo } from "react";

import { FileUploadField } from "@/components/documents";
import { FormCountField, FormDatePicker, FormTextField } from "@/components/forms/form-fields";
import { FormOptionRadioGroup, FormOptionSelectField, PlaceFields } from "@/components/forms/form-option-fields";
import { OptionHierarchyField } from "@/components/forms/option-hierarchy-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFormOptionsByGroup } from "@/features/form-options/hooks/use-form-options";
import {
    DOC_CATEGORY_SLUGS,
} from "@/components/documents/constants";
import {
    buildPersonalInfoSchemas,
    GENDER_FEMALE,
    GENDER_MALE,
    MARITAL_SINGLE,
    SPOUSE_EMPLOYED,
} from "@/components/person-forms/schemas/personal-info.schema";
import type { SectionFormApi } from "@/types/form-types";
import { useSyncFormDefaults } from "@/hooks";
import { zodFieldValidators } from "@/lib/validation-helpers";
import { MilitaryServiceFields } from "./military-service-fields";
import { t } from "@/lib/i18n";

type SectionProps = {
    form: SectionFormApi;
    uuid?: string;
    /** Grant entity the section's documents belong to. Defaults to "questionnaire". */
    entity?: string;
    /** Callback after defaults are synced — wire to syncDefaults from useSectionForm. */
    onDefaultsSynced?: (values: unknown) => void;
};

export function PersonalInfoSection({
    form,
    uuid,
    entity = "questionnaire",
    onDefaultsSynced,
}: SectionProps) {
    const maritalStatus = useSelector(
        form.store,
        (s) => s.values.personal_info?.marital_status,
    );
    const gender = useSelector(
        form.store,
        (s) => s.values.personal_info?.gender,
    );

    const isSingle = maritalStatus === MARITAL_SINGLE;
    const isMale = gender === GENDER_MALE;

    const spouseField = useSelector(
        form.store,
        (s) => s.values.personal_info?.spouse_employment_status,
    );

    const { data: genderOptions } = useFormOptionsByGroup("gender");
    const { data: bloodGroupOptions } = useFormOptionsByGroup("blood_group");
    const { data: maritalOptions } = useFormOptionsByGroup("marital_status");
    const { data: spouseOptions } = useFormOptionsByGroup(
        "spouse_employment_status",
    );
    const { data: militaryOptions } = useFormOptionsByGroup("military_status");
    const { data: religionOptions } = useFormOptionsByGroup("religion");
    const { data: religionSectOptions } =
        useFormOptionsByGroup("religion_sect");
    const { data: provinceOptions } = useFormOptionsByGroup("province");
    const { data: cityOptions } = useFormOptionsByGroup("city");

    const religion = useSelector(
        form.store,
        (s) => s.values.personal_info?.religion,
    );

    const optionsLoaded =
        genderOptions !== undefined &&
        bloodGroupOptions !== undefined &&
        maritalOptions !== undefined &&
        spouseOptions !== undefined &&
        militaryOptions !== undefined &&
        religionOptions !== undefined &&
        religionSectOptions !== undefined &&
        provinceOptions !== undefined &&
        cityOptions !== undefined;

    useSyncFormDefaults(form, optionsLoaded, onDefaultsSynced);

    const schemas = useMemo(() => {
        if (!optionsLoaded) return undefined;
        return buildPersonalInfoSchemas({
            gender: genderOptions,
            blood_group: bloodGroupOptions,
            marital_status: maritalOptions,
            spouse_employment_status: spouseOptions,
            military_status: militaryOptions,
            religion: religionOptions,
            religion_sect: religionSectOptions,
            province: provinceOptions,
            birth_place: cityOptions,
        });
    }, [
        optionsLoaded,
        genderOptions,
        bloodGroupOptions,
        maritalOptions,
        spouseOptions,
        militaryOptions,
        religionOptions,
        religionSectOptions,
        provinceOptions,
        cityOptions,
    ]);

    const religionSectOptionsUi = useMemo(() => {
        if (!religionSectOptions) return [];
        return religionSectOptions
            .filter((option) => option.parent_value === religion)
            .map((option) => ({ value: option.value, label: option.label }));
    }, [religionSectOptions, religion]);

    useEffect(() => {
        if (isSingle && spouseField) {
            const current =
                form.state.values.personal_info?.spouse_employment_status;
            if (current !== "") {
                form.setFieldValue(
                    "personal_info.spouse_employment_status",
                    "",
                    { dontUpdateMeta: true },
                );
            }
        } else if (!isSingle && !spouseField) {
            const defaultSpouseValue =
                spouseOptions?.find((option) => option.value === "housewife")
                    ?.value ??
                spouseOptions?.[0]?.value ??
                "";
            const current =
                form.state.values.personal_info?.spouse_employment_status;
            if (current !== defaultSpouseValue) {
                form.setFieldValue(
                    "personal_info.spouse_employment_status",
                    defaultSpouseValue,
                    { dontUpdateMeta: true },
                );
            }
        }
    }, [isSingle, spouseField, spouseOptions, form]);

    useEffect(() => {
        if (
            gender === GENDER_FEMALE &&
            form.state.values.personal_info?.military_status
        ) {
            form.setFieldValue("personal_info.military_status", undefined, {
                dontUpdateMeta: true,
            });
        } else if (
            gender === GENDER_MALE &&
            !form.state.values.personal_info?.military_status
        ) {
            const defaultValue = {
                status: "",
                organization: "",
                from: "",
                to: "",
                reason: "",
            };
            const current = form.state.values.personal_info?.military_status;
            if (
                !current ||
                JSON.stringify(current) !== JSON.stringify(defaultValue)
            ) {
                form.setFieldValue(
                    "personal_info.military_status",
                    defaultValue,
                    { dontUpdateMeta: true },
                );
            }
        }
    }, [gender, form]);

    const spouseIsEmployed = spouseField === SPOUSE_EMPLOYED;

    useEffect(() => {
        // Options load asynchronously; clearing before they resolve would wipe
        // a valid saved sect against an empty list (e.g. on page reload).
        if (!religionSectOptions) return;
        const currentSect = form.state.values.personal_info?.religion_sect;
        if (!currentSect) return;
        const validSects = religionSectOptionsUi.map((option) => option.value);
        if (!validSects.includes(currentSect)) {
            form.setFieldValue("personal_info.religion_sect", "", {
                dontUpdateMeta: true,
            });
        }
    }, [religionSectOptions, religionSectOptionsUi, form]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("questionnaire.steps.personal")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <form.Field
                        name="personal_info.id_number"
                        validators={
                            schemas
                                ? zodFieldValidators(
                                      schemas.fieldSchemas.id_number,
                                  )
                                : undefined
                        }
                    >
                        {(field) => (
                            <FormTextField
                                field={field}
                                label={t("questionnaire.fields.nationalId")}
                                dir="ltr"
                            />
                        )}
                    </form.Field>
                    <form.Field
                        name="personal_info.gender"
                        validators={
                            schemas
                                ? zodFieldValidators(
                                      schemas.fieldSchemas.gender,
                                  )
                                : undefined
                        }
                    >
                        {(field) => (
                            <FormOptionRadioGroup
                                field={field}
                                label={t("questionnaire.fields.gender")}
                                group="gender"
                            />
                        )}
                    </form.Field>
                    {uuid && (
                        <FileUploadField
                            uuid={uuid}
                            entity={entity}
                            categorySlug={DOC_CATEGORY_SLUGS.PERSONNEL_PHOTO}
                            label={t("questionnaire.docs.personnelPhoto")}
                            fieldKey="photo"
                            variant="avatar"
                            aspectRatio={3 / 4}
                            actionsPlacement="overlay"
                            // description="فرمت‌های مجاز: JPG، PNG، WebP"
                        />
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <form.Field
                        name="first_name"
                        validators={
                            schemas
                                ? zodFieldValidators(
                                      schemas.fieldSchemas.first_name,
                                  )
                                : undefined
                        }
                    >
                        {(field) => <FormTextField field={field} label={t("questionnaire.fields.firstName")} />}
                    </form.Field>
                    <form.Field
                        name="last_name"
                        validators={
                            schemas
                                ? zodFieldValidators(
                                      schemas.fieldSchemas.last_name,
                                  )
                                : undefined
                        }
                    >
                        {(field) => (
                            <FormTextField field={field} label={t("questionnaire.fields.lastName")} />
                        )}
                    </form.Field>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <form.Field name="personal_info.first_name_en">
                        {(field) => (
                            <FormTextField
                                field={field}
                                label={t("questionnaire.fields.firstNameEn")}
                                dir="ltr"
                            />
                        )}
                    </form.Field>
                    <form.Field name="personal_info.last_name_en">
                        {(field) => (
                            <FormTextField
                                field={field}
                                label={t("questionnaire.fields.lastNameEn")}
                                dir="ltr"
                            />
                        )}
                    </form.Field>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <form.Field
                        name="personal_info.birth_date"
                        validators={
                            schemas
                                ? zodFieldValidators(
                                      schemas.fieldSchemas.birth_date,
                                  )
                                : undefined
                        }
                    >
                        {(field) => (
                            <FormDatePicker field={field} label={t("questionnaire.fields.birthDate")} />
                        )}
                    </form.Field>
                    <form.Field
                        name="personal_info.birth_place"
                        validators={
                            schemas
                                ? zodFieldValidators(
                                      schemas.fieldSchemas.birth_place,
                                  )
                                : undefined
                        }
                    >
                        {(field) => <PlaceFields field={field} mode="city" />}
                    </form.Field>
                    <form.Field
                        name="personal_info.birth_certificate_number"
                        validators={
                            schemas
                                ? zodFieldValidators(
                                      schemas.fieldSchemas
                                          .birth_certificate_number,
                                  )
                                : undefined
                        }
                    >
                        {(field) => (
                            <FormTextField
                                field={field}
                                label={t("questionnaire.fields.birthCertificateNumber")}
                            />
                        )}
                    </form.Field>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <form.Field
                        name="personal_info.father_name"
                        validators={
                            schemas
                                ? zodFieldValidators(
                                      schemas.fieldSchemas.father_name,
                                  )
                                : undefined
                        }
                    >
                        {(field) => (
                            <FormTextField field={field} label={t("questionnaire.fields.fatherName")} />
                        )}
                    </form.Field>
                    <form.Field
                        name="personal_info.religion"
                        validators={
                            schemas
                                ? zodFieldValidators(
                                      schemas.fieldSchemas.religion,
                                  )
                                : undefined
                        }
                    >
                        {(religionField) => (
                            <form.Field
                                name="personal_info.religion_sect"
                                validators={
                                    schemas
                                        ? zodFieldValidators(
                                              schemas.fieldSchemas
                                                  .religion_sect,
                                          )
                                        : undefined
                                }
                            >
                                {(sectField) => (
                                    <OptionHierarchyField
                                        parentField={religionField}
                                        childField={sectField}
                                        parentGroup="religion"
                                        childGroup="religion_sect"
                                        parentLabel={t("questionnaire.fields.religion")}
                                        childLabel={t("questionnaire.fields.religionSect")}
                                        childValueMode="plain"
                                        label={t("questionnaire.fields.religionAndSect")}
                                        placeholder={t("questionnaire.fields.selectReligionAndSect")}
                                        deepSearch
                                    />
                                )}
                            </form.Field>
                        )}
                    </form.Field>
                    <form.Field
                        name="personal_info.blood_group"
                        validators={
                            schemas
                                ? zodFieldValidators(
                                      schemas.fieldSchemas.blood_group,
                                  )
                                : undefined
                        }
                    >
                        {(field) => (
                            <FormOptionSelectField
                                field={field}
                                label={t("questionnaire.fields.bloodGroup")}
                                group="blood_group"
                            />
                        )}
                    </form.Field>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <form.Field
                        name="personal_info.marital_status"
                        validators={
                            schemas
                                ? zodFieldValidators(
                                      schemas.fieldSchemas.marital_status,
                                  )
                                : undefined
                        }
                    >
                        {(field) => (
                            <FormOptionRadioGroup
                                field={field}
                                label={t("questionnaire.fields.maritalStatus")}
                                group="marital_status"
                            />
                        )}
                    </form.Field>
                    <form.Field name="personal_info.dependents_count">
                        {(field) => (
                            <FormCountField
                                field={field}
                                label={t("questionnaire.fields.dependentsCount")}
                            />
                        )}
                    </form.Field>
                    <form.Field name="personal_info.children_count">
                        {(field) => (
                            <FormCountField
                                field={field}
                                label={t("questionnaire.fields.childrenCount")}
                            />
                        )}
                    </form.Field>
                </div>

                {!isSingle && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <form.Field name="personal_info.spouse_employment_status">
                            {(field) => (
                                <FormOptionRadioGroup
                                    field={field}
                                    label={t("questionnaire.fields.spouseEmploymentStatus")}
                                    group="spouse_employment_status"
                                />
                            )}
                        </form.Field>
                        {spouseIsEmployed && (
                            <form.Field
                                name="personal_info.spouse_job"
                                validators={
                                    schemas
                                        ? zodFieldValidators(
                                              schemas.fieldSchemas.spouse_job,
                                          )
                                        : undefined
                                }
                            >
                                {(field) => (
                                    <FormTextField
                                        field={field}
                                        label={t("questionnaire.fields.spouseJob")}
                                    />
                                )}
                            </form.Field>
                        )}
                    </div>
                )}

                {isMale && <MilitaryServiceFields form={form} />}
            </CardContent>
        </Card>
    );
}
