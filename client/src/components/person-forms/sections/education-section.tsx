import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { FormTextField, FormCountField, FormTextarea, FormRadioGroup, FormDatePicker } from "@/components/forms/form-fields";
import { FormOptionSelectField, FormOptionComboboxField } from "@/components/forms/form-option-fields";
import {
    FileUploadField,
    MissingDocsBadge,
    RowDocsPanel,
} from "@/components/documents";
import { repeaterAttachmentColumn } from "@/components/forms/repeater-attachment-cell";
import { FormRepeater } from "@/components/forms/form-repeater";
import type { TableColumn } from "@/components/forms/form-repeater";
import { useRowDocsFeedback } from "@/features/documents/hooks/use-row-docs-feedback";
import {
    YES_NO_OPTIONS,
    parseBoolean,
} from "@/components/person-forms/constants";
import {
    DOC_CATEGORY_SLUGS,
} from "@/components/documents/constants";
import {
    educationRowLabel,
    EDUCATION_ROW_DOC_CATEGORIES,
} from "@/components/person-forms/education-docs";
import { optionEnum } from "@/features/form-options/schema";
import { useFormOptionsByGroup } from "@/features/form-options/hooks/use-form-options";
import { useEntityDocuments } from "@/hooks/use-entity-documents";
import { zodFieldValidators } from "@/lib/validation-helpers";
import { fieldSchemas } from "@/components/person-forms/schemas/education.schema";
import type { SectionFormApi } from "@/types/form-types";
import { t } from "@/lib/i18n";

type SectionProps = {
    form: SectionFormApi;
    uuid?: string;
    onPersist?: () => void;
    /** Grant entity the section's documents belong to. Defaults to "questionnaire". */
    entity?: string;
};

export function EducationSection({ form, uuid, onPersist, entity = "questionnaire" }: SectionProps) {
    const { getDocumentsBySlug } = useEntityDocuments(entity, uuid);

    const { isLoading: docsLoading, getMissing } = useRowDocsFeedback(
        {
            entity,
            uuid,
            sectionKey: "education",
            categories: EDUCATION_ROW_DOC_CATEGORIES,
            fieldKeyFor: (index) => `edu-${index}`,
        },
        [],
        { rowLabel: educationRowLabel },
    );

    const { data: degreeOptions } = useFormOptionsByGroup("degree");
    const { data: universityOptions } = useFormOptionsByGroup("university");

    const degreeLabel = (value: string | undefined) =>
        degreeOptions?.find((option) => option.value === value)?.label ?? value;

    const universityLabel = (value: string | undefined) =>
        universityOptions?.find((option) => option.value === value)?.label ?? value;

    const universitySchema = universityOptions
        ? optionEnum(universityOptions, t("questionnaire.validation.universityRequired"))
        : undefined;

    const educationColumns: TableColumn[] = [
        { key: "degree", label: t("questionnaire.fields.degree") },
        { key: "field", label: t("questionnaire.fields.field") },
        { key: "institution", label: t("questionnaire.fields.university") },
        { key: "from", label: t("questionnaire.fields.fromDate"), type: "date" },
        { key: "to", label: t("questionnaire.fields.toDate"), type: "date" },
        { key: "gpa", label: t("questionnaire.fields.gpa") },
        {
            key: "_docs_status",
            label: t("questionnaire.fields.docsStatus"),
            render: (_value, _item, index) => (
                <MissingDocsBadge missing={getMissing(index)} />
            ),
        },
        repeaterAttachmentColumn({
            categorySlug: DOC_CATEGORY_SLUGS.ACADEMIC_DEGREE,
            fieldKeyPrefix: "edu-",
            getDocumentsBySlug,
            enablePreview: true,
        }),
    ];
    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("questionnaire.steps.education")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <form.Field
                    name="education.education_records"
                    validators={zodFieldValidators(
                        fieldSchemas.education_records,
                    )}
                >
                    {(field) => (
                        <FormRepeater
                            defaultMode="table"
                            field={field}
                            label={t("questionnaire.steps.education")}
                            columns={educationColumns}
                            onPersist={onPersist}
                            getSummary={(item) => ({
                                degree: degreeLabel(item.degree as string | undefined),
                                field: item.field,
                                institution: universityLabel(item.institution as string | undefined),
                                from: item.from,
                                to: item.to,
                                gpa: item.gpa,
                            })}
                            renderHeader={(item, index) => (
                                <span className="flex items-center gap-2 font-medium">
                                    {educationRowLabel(item, index)}
                                    <MissingDocsBadge
                                        missing={getMissing(index)}
                                    />
                                </span>
                            )}
                            renderItem={(index) => {
                                const missing = getMissing(index);

                                return (
                                    <div className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <form.Field
                                            name={`education.education_records.${index}.degree`}
                                            validators={zodFieldValidators(
                                                fieldSchemas
                                                    .education_records_item
                                                    .shape.degree,
                                            )}
                                        >
                                            {(f) => (
                                                <FormOptionSelectField
                                                    field={f}
                                                    label={t("questionnaire.fields.degree")}
                                                    group="degree"
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`education.education_records.${index}.field`}
                                            validators={zodFieldValidators(
                                                fieldSchemas
                                                    .education_records_item
                                                    .shape.field,
                                            )}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.fieldOfStudy")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`education.education_records.${index}.orientation`}
                                            validators={zodFieldValidators(
                                                fieldSchemas
                                                    .education_records_item
                                                    .shape.orientation,
                                            )}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.orientation")}
                                                />
                                            )}
                                        </form.Field>
<form.Field
                                            name={`education.education_records.${index}.institution`}
                                            validators={zodFieldValidators(
                                                fieldSchemas
                                                    .education_records_item
                                                    .shape.institution,
                                            )}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.university")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`education.education_records.${index}.location`}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("forms.placeLabel")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`education.education_records.${index}.from`}
                                            validators={zodFieldValidators(
                                                fieldSchemas
                                                    .education_records_item
                                                    .shape.from,
                                            )}
                                        >
                                            {(f) => (
                                                <FormDatePicker
                                                    field={f}
                                                    label={t("questionnaire.fields.fromDate")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`education.education_records.${index}.to`}
                                            validators={zodFieldValidators(
                                                fieldSchemas
                                                    .education_records_item
                                                    .shape.to,
                                            )}
                                        >
                                            {(f) => (
                                                <FormDatePicker
                                                    field={f}
                                                    label={t("questionnaire.fields.toDate")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`education.education_records.${index}.thesis_title`}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.thesisTitle")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`education.education_records.${index}.graduation_date`}
                                            validators={zodFieldValidators(
                                                fieldSchemas
                                                    .education_records_item
                                                    .shape.graduation_date,
                                            )}
                                        >
                                            {(f) => (
                                                <FormDatePicker
                                                    field={f}
                                                    label={t("questionnaire.fields.graduationDate")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`education.education_records.${index}.gpa`}
                                            validators={zodFieldValidators(
                                                fieldSchemas
                                                    .education_records_item
                                                    .shape.gpa,
                                            )}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.gpa")}
                                                />
                                            )}
                                        </form.Field>
                                    </div>
                                    <RowDocsPanel
                                        title={t("questionnaire.education.rowDocs")}
                                        isLoading={docsLoading}
                                        missing={missing}
                                        columns={1}
                                    >
                                        {uuid && (
                                            <FileUploadField
                                                uuid={uuid}
                                                entity={entity}
                                                categorySlug={
                                                    DOC_CATEGORY_SLUGS.ACADEMIC_DEGREE
                                                }
                                                label={t("questionnaire.docs.academicDegree")}
                                                fieldKey={`edu-${index}`}
                                                sectionKey="education"
                                            />
                                        )}
                                    </RowDocsPanel>
                                </div>
                            );
                        }}
                    />
                    )}
                </form.Field>

                <div className="rounded-lg border p-4 space-y-4">
                    <span className="text-sm font-medium">{t("questionnaire.education.studentStatus")}</span>
                    <form.Field name="education.is_student">
                        {(field) => (
                            <Field>
                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        id={field.name}
                                        checked={!!field.state.value}
                                        onCheckedChange={(checked) =>
                                            field.handleChange(!!checked)
                                        }
                                    />
                                    <FieldLabel htmlFor={field.name}>
                                        {t("questionnaire.education.isStudent")}
                                    </FieldLabel>
                                </div>
                            </Field>
                        )}
                    </form.Field>

                    <form.Field name="education.is_student">
                        {(field) =>
                            field.state.value ? (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <form.Field
                                            name="education.student_degree"
                                            validators={zodFieldValidators(
                                                fieldSchemas.student_degree,
                                            )}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.studentDegree")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name="education.student_field"
                                            validators={zodFieldValidators(
                                                fieldSchemas.student_field,
                                            )}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.fieldOfStudy")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name="education.student_university"
                                            validators={
                                                universitySchema
                                                    ? zodFieldValidators(universitySchema)
                                                    : undefined
                                            }
                                        >
                                            {(f) => (
                                                <FormOptionComboboxField
                                                    field={f}
                                                    label={t("questionnaire.fields.university")}
                                                    group="university"
                                                />
                                            )}
                                        </form.Field>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <form.Field
                                            name="education.student_country"
                                            validators={zodFieldValidators(
                                                fieldSchemas.student_country,
                                            )}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.country")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name="education.student_city"
                                            validators={zodFieldValidators(
                                                fieldSchemas.student_city,
                                            )}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.city")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field name="education.student_semester">
                                            {(f) => (
                                                <FormCountField
                                                    field={f}
                                                    label={t("questionnaire.fields.currentSemester")}
                                                />
                                            )}
                                        </form.Field>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <form.Field name="education.passed_units">
                                            {(f) => (
                                                <FormCountField
                                                    field={f}
                                                    label={t("questionnaire.fields.passedUnits")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field name="education.remaining_units">
                                            {(f) => (
                                                <FormCountField
                                                    field={f}
                                                    label={t("questionnaire.fields.remainingUnits")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name="education.student_gpa"
                                            validators={zodFieldValidators(
                                                fieldSchemas.student_gpa,
                                            )}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.gpa")}
                                                />
                                            )}
                                        </form.Field>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <form.Field
                                            name="education.study_start"
                                            validators={zodFieldValidators(
                                                fieldSchemas.study_start,
                                            )}
                                        >
                                            {(f) => (
                                                <FormDatePicker
                                                    field={f}
                                                    label={t("questionnaire.fields.studyStartDate")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name="education.expected_graduation"
                                            validators={zodFieldValidators(
                                                fieldSchemas.expected_graduation,
                                            )}
                                        >
                                            {(f) => (
                                                <FormDatePicker
                                                    field={f}
                                                    label={t("questionnaire.fields.expectedGraduation")}
                                                />
                                            )}
                                        </form.Field>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <form.Field name="education.thesis_submitted">
                                            {(f) => (
                                                <FormRadioGroup
                                                    field={f}
                                                    label={t("questionnaire.education.thesisSubmitted")}
                                                    options={YES_NO_OPTIONS}
                                                    parseValue={parseBoolean}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name="education.student_thesis_title"
                                            validators={zodFieldValidators(
                                                fieldSchemas.student_thesis_title,
                                            )}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.thesisTitle")}
                                                />
                                            )}
                                        </form.Field>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <form.Field name="education.free_days_per_week">
                                            {(f) => (
                                                <FormCountField
                                                    field={f}
                                                    label={t("questionnaire.fields.freeDaysPerWeek")}
                                                />
                                            )}
                                        </form.Field>
                                    </div>
                                </div>
                            ) : null
                        }
                    </form.Field>

                    <form.Field name="education.education_description">
                        {(f) => (
                            <FormTextarea field={f} label={t("questionnaire.education.description")} />
                        )}
                    </form.Field>
                </div>
            </CardContent>
        </Card>
    );
}
