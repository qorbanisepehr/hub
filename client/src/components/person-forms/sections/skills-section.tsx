import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { FormTextField, FormSelectField, FormDatePicker } from "@/components/forms/form-fields";
import { FormOptionSelectField } from "@/components/forms/form-option-fields";
import { FileUploadField } from "@/components/documents";
import { repeaterAttachmentColumn } from "@/components/forms/repeater-attachment-cell";
import { FormRepeater } from "@/components/forms/form-repeater";
import type { TableColumn } from "@/components/forms/form-repeater";
import {
    LANGUAGE_LEVEL_OPTIONS,
    SOFTWARE_LEVEL_OPTIONS,
} from "@/components/person-forms/constants";
import {
    DOC_CATEGORY_SLUGS,
} from "@/components/documents/constants";
import { useFormOptionsByGroup } from "@/features/form-options/hooks/use-form-options";
import { useEntityDocuments } from "@/hooks/use-entity-documents";
import { zodFieldValidators } from "@/lib/validation-helpers";
import { fieldSchemas } from "@/components/person-forms/schemas/skills.schema";
import type { SectionFormApi } from "@/types/form-types";
import { t } from "@/lib/i18n";

type SectionProps = {
    form: SectionFormApi;
    uuid?: string;
    onPersist?: () => void;
    /** Grant entity the section's documents belong to. Defaults to "questionnaire". */
    entity?: string;
};

const LANGUAGE_COLUMNS: TableColumn[] = [
    { key: "language", label: t("questionnaire.fields.language") },
    { key: "reading", label: t("questionnaire.fields.reading") },
    { key: "writing", label: t("questionnaire.fields.writing") },
    { key: "speaking", label: t("questionnaire.fields.speaking") },
    { key: "comprehension", label: t("questionnaire.fields.comprehension") },
];

const SOFTWARE_COLUMNS: TableColumn[] = [
    { key: "name", label: t("questionnaire.fields.software") },
    {
        key: "level",
        label: t("questionnaire.fields.skillLevel"),
        render: (v: unknown) => {
            const labels: Record<string, string> = {
                "1": t("questionnaire.skills.levelBeginner"),
                "2": t("questionnaire.skills.levelIntermediate"),
                "3": t("questionnaire.skills.levelGood"),
                "4": t("questionnaire.skills.levelExcellent"),
            };
            return labels[String(v)] ?? String(v ?? "—");
        },
    },
];

const CERTIFICATE_COLUMNS: TableColumn[] = [
    { key: "title", label: t("questionnaire.fields.title") },
    { key: "expire_at", label: t("questionnaire.fields.expireAt"), type: "date" },
];

function SoftwareItem({
    form,
    index,
    prefix,
}: {
    form: SectionFormApi;
    index: number;
    prefix: string;
}) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form.Field
                name={`${prefix}.${index}.name`}
                validators={zodFieldValidators(
                    fieldSchemas.software_skill_name,
                )}
            >
                {(f) => <FormTextField field={f} label={t("questionnaire.fields.softwareName")} />}
            </form.Field>
            <form.Field name={`${prefix}.${index}.level`}>
                {(f) => (
                    <FormSelectField
                        field={f}
                        label={t("questionnaire.fields.skillLevel")}
                        options={SOFTWARE_LEVEL_OPTIONS}
                    />
                )}
            </form.Field>
        </div>
    );
}

export function SkillsSection({ form, uuid, onPersist, entity = "questionnaire" }: SectionProps) {
    const { getDocumentsBySlug } = useEntityDocuments(entity, uuid);

    const { data: languageOptions } = useFormOptionsByGroup("language");
    const languageLabel = (value: string | undefined) =>
        languageOptions?.find((option) => option.value === value)?.label ??
        value;

    const languageColumns: TableColumn[] = [
        ...LANGUAGE_COLUMNS,
        repeaterAttachmentColumn({
            categorySlug: DOC_CATEGORY_SLUGS.LANGUAGE_CERTIFICATE,
            fieldKeyPrefix: "lang-",
            getDocumentsBySlug,
            enablePreview: true,
            }),
    ];
    const specializedColumns: TableColumn[] = [
        ...SOFTWARE_COLUMNS,
        repeaterAttachmentColumn({
            categorySlug: DOC_CATEGORY_SLUGS.SKILL_CERTIFICATE,
            fieldKeyPrefix: "sw-spec-",
            getDocumentsBySlug,
            enablePreview: true,
            }),
    ];
    const generalColumns: TableColumn[] = [
        ...SOFTWARE_COLUMNS,
        repeaterAttachmentColumn({
            categorySlug: DOC_CATEGORY_SLUGS.SKILL_CERTIFICATE,
            fieldKeyPrefix: "sw-gen-",
            getDocumentsBySlug,
            enablePreview: true,
            }),
    ];
    const certificateColumns: TableColumn[] = [
        ...CERTIFICATE_COLUMNS,
        repeaterAttachmentColumn({
            categorySlug: DOC_CATEGORY_SLUGS.COURSE_CERTIFICATES,
            fieldKeyPrefix: "cert-",
            getDocumentsBySlug,
            enablePreview: true,
            }),
    ];
    const specialSkillColumns: TableColumn[] = [
        { key: "value", label: t("questionnaire.fields.skill") },
        repeaterAttachmentColumn({
            categorySlug: DOC_CATEGORY_SLUGS.SKILL_CERTIFICATE,
            fieldKeyPrefix: "spc-",
            getDocumentsBySlug,
            enablePreview: true,
            }),
    ];

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("questionnaire.steps.skills")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
                {/* Languages */}
                <form.Field name="skills.languages">
                    {(field) => (
                        <FormRepeater
                            field={field}
                            label={t("questionnaire.skills.languages")}
                            columns={languageColumns}
                            onPersist={onPersist}
                            getSummary={(item) => ({
                                language: languageLabel(item.language as string | undefined),
                                reading: item.reading,
                                writing: item.writing,
                                speaking: item.speaking,
                                comprehension: item.comprehension,
                            })}
                            renderItem={(index) => (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                        <form.Field
                                            name={`skills.languages.${index}.language`}
                                            validators={zodFieldValidators(
                                                fieldSchemas.language,
                                            )}
                                        >
                                            {(f) => (
                                                <FormOptionSelectField
                                                    field={f}
                                                    label={t("questionnaire.fields.language")}
                                                    group="language"
                                                    placeholder={t("questionnaire.fields.selectLanguage")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`skills.languages.${index}.reading`}
                                        >
                                            {(f) => (
                                                <FormSelectField
                                                    field={f}
                                                    label={t("questionnaire.fields.reading")}
                                                    options={
                                                        LANGUAGE_LEVEL_OPTIONS
                                                    }
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`skills.languages.${index}.writing`}
                                        >
                                            {(f) => (
                                                <FormSelectField
                                                    field={f}
                                                    label={t("questionnaire.fields.writing")}
                                                    options={
                                                        LANGUAGE_LEVEL_OPTIONS
                                                    }
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`skills.languages.${index}.speaking`}
                                        >
                                            {(f) => (
                                                <FormSelectField
                                                    field={f}
                                                    label={t("questionnaire.fields.speaking")}
                                                    options={
                                                        LANGUAGE_LEVEL_OPTIONS
                                                    }
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`skills.languages.${index}.comprehension`}
                                        >
                                            {(f) => (
                                                <FormSelectField
                                                    field={f}
                                                    label={t("questionnaire.fields.comprehension")}
                                                    options={
                                                        LANGUAGE_LEVEL_OPTIONS
                                                    }
                                                />
                                            )}
                                        </form.Field>
                                    </div>
                                    {uuid && (
                                        <FileUploadField
                                            uuid={uuid}
                                            entity={entity}
                                            categorySlug={
                                                DOC_CATEGORY_SLUGS.LANGUAGE_CERTIFICATE
                                            }
                                            label={t("questionnaire.docs.languageCertificate")}
                                            fieldKey={`lang-${index}`}
                                        />
                                    )}
                                </div>
                            )}
                        />
                    )}
                </form.Field>

                <Separator />

                {/* Software Skills — grouped under one heading */}
                <div className="space-y-4">
                    <span className="text-sm font-medium">
                        {t("questionnaire.skills.software")}
                    </span>

                    <form.Field name="skills.software_skills.specialized">
                        {(field) => (
                            <FormRepeater
                                field={field}
                                label={t("questionnaire.skills.specialized")}
                                columns={specializedColumns}
                                maxItems={8}
                                onPersist={onPersist}
                                getSummary={(item) => ({
                                    name: item.name,
                                    level: item.level,
                                })}
                                renderItem={(index) => (
                                    <div className="space-y-4">
                                        <SoftwareItem
                                            form={form}
                                            index={index}
                                            prefix="skills.software_skills.specialized"
                                        />
                                        {uuid && (
                                            <FileUploadField
                                                uuid={uuid}
                                                entity={entity}
                                                categorySlug={
                                                    DOC_CATEGORY_SLUGS.SKILL_CERTIFICATE
                                                }
                                                label={t("questionnaire.skills.softwareCertificate")}
                                                fieldKey={`sw-spec-${index}`}
                                            />
                                        )}
                                    </div>
                                )}
                            />
                        )}
                    </form.Field>

                    <form.Field name="skills.software_skills.general">
                        {(field) => (
                            <FormRepeater
                                field={field}
                                label={t("questionnaire.skills.general")}
                                columns={generalColumns}
                                maxItems={4}
                                onPersist={onPersist}
                                getSummary={(item) => ({
                                    name: item.name,
                                    level: item.level,
                                })}
                                renderItem={(index) => (
                                    <div className="space-y-4">
                                        <SoftwareItem
                                            form={form}
                                            index={index}
                                            prefix="skills.software_skills.general"
                                        />
                                        {uuid && (
                                            <FileUploadField
                                                uuid={uuid}
                                                entity={entity}
                                                categorySlug={
                                                    DOC_CATEGORY_SLUGS.SKILL_CERTIFICATE
                                                }
                                                label={t("questionnaire.skills.softwareCertificate")}
                                                fieldKey={`sw-gen-${index}`}
                                            />
                                        )}
                                    </div>
                                )}
                            />
                        )}
                    </form.Field>
                </div>

                <Separator />

                {/* Certificates */}
                <form.Field name="skills.certificates">
                    {(field) => (
                        <FormRepeater
                            field={field}
                            label={t("questionnaire.skills.certificates")}
                            columns={certificateColumns}
                            onPersist={onPersist}
                            getSummary={(item) => ({
                                title: item.title,
                                expire_at: item.expire_at,
                            })}
                            renderItem={(index) => (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <form.Field
                                            name={`skills.certificates.${index}.title`}
                                            validators={zodFieldValidators(
                                                fieldSchemas.certificate_title,
                                            )}
                                        >
                                            {(f) => (
                                                <FormTextField
                                                    field={f}
                                                    label={t("questionnaire.fields.title")}
                                                />
                                            )}
                                        </form.Field>
                                        <form.Field
                                            name={`skills.certificates.${index}.expire_at`}
                                        >
                                            {(f) => (
                                                <FormDatePicker
                                                    field={f}
                                                    label={t("questionnaire.fields.expireAt")}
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
                                            label={t("questionnaire.skills.certificateFile")}
                                            fieldKey={`cert-${index}`}
                                        />
                                    )}
                                </div>
                            )}
                        />
                    )}
                </form.Field>

                <Separator />

                {/* Special Skills */}
                <form.Field name="skills.special_skills">
                    {(field) => (
                        <FormRepeater
                            field={field}
                            label={t("questionnaire.skills.special")}
                            columns={specialSkillColumns}
                            onPersist={onPersist}
                            getSummary={(item) => ({
                                value: typeof item === "string" ? item : "",
                            })}
                            renderItem={(index) => (
                                <div className="space-y-4">
                                    <form.Field
                                        name={`skills.special_skills.${index}`}
                                        validators={zodFieldValidators(
                                            fieldSchemas.special_skill_item,
                                        )}
                                    >
                                        {(f) => (
                                            <FormTextField
                                                field={f}
                                                label={t("questionnaire.skills.skillItem", { n: (index + 1).toLocaleString("fa-IR") })}
                                                placeholder={t("questionnaire.fields.skillName")}
                                            />
                                        )}
                                    </form.Field>
                                    {uuid && (
                                        <FileUploadField
                                            uuid={uuid}
                                            entity={entity}
                                            categorySlug={
                                                DOC_CATEGORY_SLUGS.SKILL_CERTIFICATE
                                            }
                                            label={t("questionnaire.docs.skillCertificate")}
                                            fieldKey={`spc-${index}`}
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
