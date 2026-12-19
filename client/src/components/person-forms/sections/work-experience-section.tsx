import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormTextField, FormNumberField, FormTextarea, FormRadioGroup, FormDatePicker } from "@/components/forms/form-fields";
import { FileUploadField } from "@/components/documents";
import { repeaterAttachmentColumn } from "@/components/forms/repeater-attachment-cell";
import { FormRepeater } from "@/components/forms/form-repeater";
import type { TableColumn } from "@/components/forms/form-repeater";
import {
    YES_NO_OPTIONS,
    parseBoolean,
} from "@/components/person-forms/constants";
import {
    DOC_CATEGORY_SLUGS,
} from "@/components/documents/constants";
import { useEntityDocuments } from "@/hooks/use-entity-documents";
import { zodFieldValidators } from "@/lib/validation-helpers";
import { fieldSchemas } from "@/components/person-forms/schemas/work-experience.schema";
import type { SectionFormApi } from "@/types/form-types";
import { t } from "@/lib/i18n";

type SectionProps = {
    form: SectionFormApi;
    uuid?: string;
    onPersist?: () => void;
    /** Grant entity the section's documents belong to. Defaults to "questionnaire". */
    entity?: string;
};

const WORK_COLUMNS: TableColumn[] = [
    { key: "company", label: t("questionnaire.fields.company") },
    { key: "position", label: t("questionnaire.fields.position") },
    { key: "industry", label: t("questionnaire.fields.industry") },
    { key: "from", label: t("questionnaire.fields.fromDate"), type: "date" },
    { key: "to", label: t("questionnaire.fields.toDate"), type: "date" },
    { key: "contract_type", label: t("questionnaire.fields.contractType") },
];

export function WorkExperienceSection({ form, uuid, onPersist, entity = "questionnaire" }: SectionProps) {
    const { getDocumentsBySlug } = useEntityDocuments(entity, uuid);
    const workColumns: TableColumn[] = [
        ...WORK_COLUMNS,
        repeaterAttachmentColumn({
            categorySlug: DOC_CATEGORY_SLUGS.EMPLOYMENT_CERTIFICATE,
            fieldKeyPrefix: "work-",
            getDocumentsBySlug,
            enablePreview: true,
            }),
    ];
    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("questionnaire.steps.workExperience")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <form.Field name="work_experience.work_experiences">
                    {(field) => (
                        <FormRepeater
                            defaultMode="table"
                            field={field}
                            label={t("questionnaire.steps.workExperience")}
                            columns={workColumns}
                            onPersist={onPersist}
                            getSummary={(item) => ({
                                company: item.company,
                                position: item.position,
                                industry: item.industry,
                                from: item.from,
                                to: item.to,
                                contract_type: item.contract_type,
                            })}
                            renderItem={(index) => (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <form.Field
                                            name={`work_experience.work_experiences.${index}.company`}
                                            validators={zodFieldValidators(fieldSchemas.company)}
                                        >
                                            {(f) => <FormTextField field={f} label={t("questionnaire.fields.company")} />}
                                        </form.Field>
                                        <form.Field
                                            name={`work_experience.work_experiences.${index}.location`}
                                        >
                                            {(f) => <FormTextField field={f} label={t("questionnaire.fields.workplace")} />}
                                        </form.Field>
                                        <form.Field
                                            name={`work_experience.work_experiences.${index}.industry`}
                                        >
                                            {(f) => <FormTextField field={f} label={t("questionnaire.fields.industry")} />}
                                        </form.Field>
                                        <form.Field
                                            name={`work_experience.work_experiences.${index}.position`}
                                            validators={zodFieldValidators(fieldSchemas.position)}
                                        >
                                            {(f) => <FormTextField field={f} label={t("questionnaire.fields.jobPosition")} />}
                                        </form.Field>
                                        <form.Field
                                            name={`work_experience.work_experiences.${index}.from`}
                                            validators={zodFieldValidators(fieldSchemas.from)}
                                        >
                                            {(f) => <FormDatePicker field={f} label={t("questionnaire.fields.fromDate")} />}
                                        </form.Field>
                                        <form.Field
                                            name={`work_experience.work_experiences.${index}.to`}
                                            validators={zodFieldValidators(fieldSchemas.to)}
                                        >
                                            {(f) => <FormDatePicker field={f} label={t("questionnaire.fields.toDate")} />}
                                        </form.Field>
                                        <form.Field
                                            name={`work_experience.work_experiences.${index}.contract_type`}
                                        >
                                            {(f) => <FormTextField field={f} label={t("questionnaire.fields.contractType")} />}
                                        </form.Field>
                                        <form.Field name={`work_experience.work_experiences.${index}.phone`}>
                                            {(f) => <FormTextField field={f} label={t("questionnaire.fields.phone")} dir="ltr" />}
                                        </form.Field>
                                        <form.Field
                                            name={`work_experience.work_experiences.${index}.manager_name`}
                                        >
                                            {(f) => <FormTextField field={f} label={t("questionnaire.fields.managerName")} />}
                                        </form.Field>
                                        <form.Field
                                            name={`work_experience.work_experiences.${index}.last_salary`}
                                        >
                                            {(f) => <FormNumberField field={f} label={t("questionnaire.fields.lastSalary")} />}
                                        </form.Field>
                                        <div className="md:col-span-3">
                                            <form.Field
                                                name={`work_experience.work_experiences.${index}.leave_reason`}
                                            >
                                                {(f) => <FormTextarea field={f} label={t("questionnaire.fields.leaveReason")} />}
                                            </form.Field>
                                        </div>
                                    </div>
                                    {uuid && (
                                        <FileUploadField
                                            uuid={uuid}
                                            entity={entity}
                                            categorySlug={
                                                DOC_CATEGORY_SLUGS.EMPLOYMENT_CERTIFICATE
                                            }
                                            label={t("questionnaire.docs.employmentCertificate")}
                                            fieldKey={`work-${index}`}
                                        />
                                    )}
                                </div>
                            )}
                        />
                    )}
                </form.Field>

                <form.Field name="work_experience.achievements">
                    {(field) => <FormTextarea field={field} label={t("questionnaire.fields.achievements")} />}
                </form.Field>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <form.Field name="work_experience.allow_contact_previous_managers">
                        {(field) => (
                            <FormRadioGroup
                                field={field}
                                label={t("questionnaire.fields.allowContactManagers")}
                                options={YES_NO_OPTIONS}
                                parseValue={parseBoolean}
                            />
                        )}
                    </form.Field>
                </div>

                <form.Field name="work_experience.contact_restriction_description">
                    {(field) => (
                        <FormTextarea field={field} label={t("questionnaire.fields.contactRestrictionDescription")} />
                    )}
                </form.Field>
            </CardContent>
        </Card>
    );
}
