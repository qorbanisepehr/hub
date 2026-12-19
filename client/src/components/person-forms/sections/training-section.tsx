import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormTextField, FormTextarea, FormDatePicker } from "@/components/forms/form-fields";
import { FileUploadField } from "@/components/documents";
import { repeaterAttachmentColumn } from "@/components/forms/repeater-attachment-cell";
import { FormRepeater } from "@/components/forms/form-repeater";
import type { TableColumn } from "@/components/forms/form-repeater";
import {
    DOC_CATEGORY_SLUGS,
} from "@/components/documents/constants";
import { useEntityDocuments } from "@/hooks/use-entity-documents";
import { zodFieldValidators } from "@/lib/validation-helpers";
import { fieldSchemas } from "@/components/person-forms/schemas/training.schema";
import type { SectionFormApi } from "@/types/form-types";
import { t } from "@/lib/i18n";

type SectionProps = {
    form: SectionFormApi;
    uuid?: string;
    onPersist?: () => void;
    /** Grant entity the section's documents belong to. Defaults to "questionnaire". */
    entity?: string;
};

const COURSE_COLUMNS: TableColumn[] = [
    { key: "course_name", label: t("questionnaire.fields.courseName") },
    { key: "institution", label: t("questionnaire.fields.organization") },
    { key: "duration", label: t("questionnaire.fields.duration") },
    { key: "held_at", label: t("questionnaire.fields.heldAt"), type: "date" },
];

const RESEARCH_COLUMNS: TableColumn[] = [
    { key: "title", label: t("questionnaire.fields.title") },
    { key: "_attachment", label: t("questionnaire.fields.attachment") },
];

export function TrainingSection({ form, uuid, onPersist, entity = "questionnaire" }: SectionProps) {
    const { getDocumentsBySlug } = useEntityDocuments(entity, uuid);
    const courseColumns: TableColumn[] = [
        ...COURSE_COLUMNS,
        repeaterAttachmentColumn({
            categorySlug: DOC_CATEGORY_SLUGS.COURSE_CERTIFICATES,
            fieldKeyPrefix: "train-",
            getDocumentsBySlug,
            enablePreview: true,
            }),
    ];
    const researchColumns: TableColumn[] = [
        ...RESEARCH_COLUMNS,
        repeaterAttachmentColumn({
            categorySlug: DOC_CATEGORY_SLUGS.RESEARCH_DOCUMENTS,
            fieldKeyPrefix: "res-",
            getDocumentsBySlug,
            enablePreview: true,
            }),
    ];

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("questionnaire.steps.training")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <form.Field name="training.training_courses">
                    {(field) => (
                        <FormRepeater
                            defaultMode="table"
                            field={field}
                            label={t("questionnaire.training.courses")}
                            columns={courseColumns}
                            onPersist={onPersist}
                            getSummary={(item) => ({
                                course_name: item.course_name,
                                institution: item.institution,
                                duration: item.duration,
                                held_at: item.held_at,
                            })}
                            renderItem={(index) => (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <form.Field
                                            name={`training.training_courses.${index}.course_name`}
                                            validators={zodFieldValidators(
                                                fieldSchemas.course_name,
                                            )}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.courseName")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`training.training_courses.${index}.duration`}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.duration")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`training.training_courses.${index}.institution`}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.hostOrganization")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`training.training_courses.${index}.held_at`}
                                        >
                                            {(f) => (
                                                <FormDatePicker
                                                    field={f}
                                                    label={t("questionnaire.fields.heldAt")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`training.training_courses.${index}.certificate`}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.certificate")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`training.training_courses.${index}.evaluation`}
                                        >
                                            {(f) => (
                                                <FormTextarea
                                                    field={f}
                                                    label={t("questionnaire.fields.courseEvaluation")}
                                                />
                                            )}
                                        </form.Field>

                                    </div>
                                    {uuid && (
                                        <FileUploadField
                                            uuid={uuid}
                                            entity={entity}
                                            categorySlug={
                                                DOC_CATEGORY_SLUGS.COURSE_CERTIFICATES
                                            }
                                            label={t("questionnaire.docs.courseCertificate")}
                                            fieldKey={`train-${index}`}
                                        />
                                    )}
                                </div>
                            )}
                        />
                    )}
                </form.Field>

                <form.Field name="training.professional_memberships">
                    {(field) => (
                        <FormTextarea field={field} label={t("questionnaire.fields.professionalMemberships")} />
                    )}
                </form.Field>

<form.Field name="training.researches">
                    {(field) => (
                        <FormRepeater
                            defaultMode="table"
                            field={field}
                            label={t("questionnaire.training.researches")}
                            columns={researchColumns}
                            onPersist={onPersist}
                            getSummary={(item) => ({
                                title: item.title,
                            })}
                            renderHeader={(item, index) => (
                                <span>
                                    {String(item.title || t("questionnaire.training.researchItem", { n: (index + 1).toLocaleString("fa-IR") }))}
                                </span>
                            )}
                            renderItem={(index) => (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 gap-4">
                                        <form.Field
                                            name={`training.researches.${index}.title`}
                                            validators={zodFieldValidators(
                                                fieldSchemas.research_title,
                                            )}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.title")}
                                                />
                                            )}
                                        </form.Field>
                                    </div>
                                    {uuid && (
                                        <FileUploadField
                                            uuid={uuid}
                                            entity={entity}
                                            categorySlug={
                                                DOC_CATEGORY_SLUGS.RESEARCH_DOCUMENTS
                                            }
                                            label={t("questionnaire.docs.researchDocument")}
                                            fieldKey={`res-${index}`}
                                        />
                                    )}
                                </div>
                            )}
                        />
                    )}
                </form.Field>
            </CardContent>
        </Card>
    );
}
