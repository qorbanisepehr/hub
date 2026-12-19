import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionRow } from "@/components/shared/section-row";
import { useQuestionnaireDocuments } from "@/features/questionnaire/hooks/use-questionnaire-documents";
import type { QuestionnaireDocument } from "@/features/questionnaire/hooks/use-questionnaire-documents";
import type {
    Questionnaire,
    QuestionnaireFormApi,
} from "@/features/questionnaire/types";
import {
    DOC_CATEGORY_SLUGS,
} from "@/components/documents/constants";
import {
    QUESTIONNAIRE_VALIDATION_SECTIONS,
    QUESTIONNAIRE_DOC_REQUIREMENTS,
    WIZARD_STEPS,
} from "@/features/questionnaire/constants";
import { buildSubmitValidator } from "@/features/questionnaire/validation";
import { useQuestionnaireSubmitOptions } from "@/features/questionnaire/hooks/use-questionnaire-submit-options";
import { FormValidationSummary } from "@/components/forms/form-validation-summary";
import {
    groupFieldErrorsBySection,
    validateDocumentRequirements,
} from "@/lib/validation-helpers";
import { toPersianDate } from "@/lib/date-format";
import { QuestionnaireDocumentPreview } from "@/components/documents";
import { DocumentViewer } from "@/components/documents";
import { PersonalInfoView } from "@/components/section-views/personal-info-view";
import { ContactInfoView } from "@/components/section-views/contact-info-view";
import { EducationView } from "@/components/section-views/education-view";
import { WorkExperienceView } from "@/components/section-views/work-experience-view";
import { SkillsView } from "@/components/section-views/skills-view";
import { TrainingView } from "@/components/section-views/training-view";
import { AdditionalInfoView } from "@/components/section-views/additional-info-view";
import {
    SectionEditButton,
} from "@/components/section-views/section-card";
import { useOptionLabel, useOptionLabels } from "@/components/section-views/use-option-label";
import { t } from "@/lib/i18n";

type SectionProps = {
    form: QuestionnaireFormApi;
    questionnaire?: Questionnaire | null;
    onNavigateToStep?: (step: number) => void;
};

function YesNo({ value }: { value: boolean | undefined }) {
    return <span>{value ? t("questionnaire.fields.yes") : t("questionnaire.fields.no")}</span>;
}

const SECTION_DOCS: { step: number; label: string; slugs: string[] }[] = [
    { step: 0, label: t("questionnaire.review.identityDocs"), slugs: [DOC_CATEGORY_SLUGS.PERSONNEL_PHOTO, DOC_CATEGORY_SLUGS.NATIONAL_CARD, DOC_CATEGORY_SLUGS.BIRTH_CERTIFICATE] },
    { step: 2, label: t("questionnaire.review.educationDocs"), slugs: [DOC_CATEGORY_SLUGS.ACADEMIC_DEGREE] },
    { step: 3, label: t("questionnaire.review.workDocs"), slugs: [DOC_CATEGORY_SLUGS.EMPLOYMENT_CERTIFICATE] },
    { step: 4, label: t("questionnaire.review.skillDocs"), slugs: [DOC_CATEGORY_SLUGS.LANGUAGE_CERTIFICATE, DOC_CATEGORY_SLUGS.COURSE_CERTIFICATES, DOC_CATEGORY_SLUGS.SKILL_CERTIFICATE] },
    { step: 5, label: t("questionnaire.review.trainingDocs"), slugs: [DOC_CATEGORY_SLUGS.COURSE_CERTIFICATES, DOC_CATEGORY_SLUGS.RESEARCH_DOCUMENTS] },
    { step: 7, label: t("questionnaire.review.jobDocs"), slugs: [DOC_CATEGORY_SLUGS.RESUME, DOC_CATEGORY_SLUGS.COVER_LETTER] },
];

export function ReviewSection({ form, questionnaire, onNavigateToStep }: SectionProps) {
    const v = form.state.values;
    const pi = v.personal_info ?? {};
    const ci = v.contact_info ?? {};
    const edu = v.education ?? {};
    const work = v.work_experience ?? {};
    const skills = v.skills ?? {};
    const training = v.training ?? {};
    const additional = v.additional_info ?? {};
    const job = v.job_request ?? {};

    const employmentTypeLabel = useOptionLabel("employment_type", job.employment_type as string);
    const preferredWorkplaceLabels = useOptionLabels(
        "preferred_workplace",
        job.preferred_workplace as string[] | undefined,
    );

    const { documents, isLoading: documentsLoading, getDocumentsBySlug } =
        useQuestionnaireDocuments(questionnaire?.uuid);

    const { submitOptions } = useQuestionnaireSubmitOptions();

    const validateSubmit = useMemo(
        () => buildSubmitValidator(submitOptions),
        [submitOptions],
    );

    const validation = validateSubmit(form.state.values);
    const docMessages = documentsLoading
        ? []
        : validateDocumentRequirements(documents, QUESTIONNAIRE_DOC_REQUIREMENTS);
    const validationGroups = groupFieldErrorsBySection(
        validation.fieldErrors,
        QUESTIONNAIRE_VALIDATION_SECTIONS,
    );

    function docsFor(slugs: string[]): QuestionnaireDocument[] {
        return slugs.flatMap((slug) => getDocumentsBySlug(slug));
    }

    function docsForStep(step: number): QuestionnaireDocument[] {
        return docsFor(SECTION_DOCS.find((s) => s.step === step)?.slugs ?? []);
    }

    const hasAnyDoc = documents.length > 0;

    const edit = (step: number) => () => onNavigateToStep?.(step);

    return (
        <div className="space-y-4">
            <FormValidationSummary
                groups={validationGroups}
                docMessages={docMessages}
                onNavigateToStep={onNavigateToStep}
                steps={WIZARD_STEPS}
            />

            <Card>
                <CardHeader>
                    <CardTitle>{t("questionnaire.review.title")}</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">
                        {t("questionnaire.review.description")}
                    </p>
                </CardContent>
            </Card>

            <PersonalInfoView
                data={{
                    ...pi,
                    first_name: v.first_name,
                    last_name: v.last_name,
                }}
                title={t("questionnaire.steps.personal")}
                action={<SectionEditButton onClick={edit(0)} />}
                extra={
                    <QuestionnaireDocumentPreview
                        documents={docsForStep(0)}
                        variant="compact"
                        className="mt-4 pt-4 border-t"
                    />
                }
            />

            <ContactInfoView
                data={{
                    ...ci,
                    email: v.email,
                    mobile: v.mobile,
                }}
                title={t("questionnaire.steps.contact")}
                action={<SectionEditButton onClick={edit(1)} />}
            />

            <EducationView
                data={edu}
                title={t("questionnaire.steps.education")}
                action={<SectionEditButton onClick={edit(2)} />}
                extra={
                    <QuestionnaireDocumentPreview
                        documents={docsForStep(2)}
                        variant="compact"
                        className="mt-4 pt-4 border-t"
                    />
                }
            />

            <WorkExperienceView
                data={work}
                title={t("questionnaire.steps.workExperience")}
                action={<SectionEditButton onClick={edit(3)} />}
                extra={
                    <QuestionnaireDocumentPreview
                        documents={docsForStep(3)}
                        variant="compact"
                        className="mt-4 pt-4 border-t"
                    />
                }
            />

            <SkillsView
                data={skills}
                title={t("questionnaire.steps.skills")}
                action={<SectionEditButton onClick={edit(4)} />}
                extra={
                    <QuestionnaireDocumentPreview
                        documents={docsForStep(4)}
                        variant="compact"
                        className="mt-4 pt-4 border-t"
                    />
                }
            />

            <TrainingView
                data={training}
                title={t("questionnaire.steps.training")}
                action={<SectionEditButton onClick={edit(5)} />}
                extra={
                    <QuestionnaireDocumentPreview
                        documents={docsForStep(5)}
                        variant="compact"
                        className="mt-4 pt-4 border-t"
                    />
                }
            />

            <AdditionalInfoView
                data={additional}
                title={t("questionnaire.steps.additional")}
                action={<SectionEditButton onClick={edit(6)} />}
            />

            {/* ── نوع درخواست همکاری ── */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>{t("questionnaire.steps.jobRequest")}</CardTitle>
                    <SectionEditButton onClick={edit(7)} />
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <SectionRow variant="column" label={t("questionnaire.fields.employmentKind")} value={employmentTypeLabel} />
                        <SectionRow variant="column" label={t("questionnaire.fields.expectedMonthlySalary")} value={job.expected_monthly_salary} />
                        <SectionRow variant="column" label={t("questionnaire.fields.expectedHourlySalary")} value={job.expected_hourly_salary} />
                        <SectionRow variant="column" label={t("questionnaire.fields.minimumHoursPerMonth")} value={job.minimum_hours_per_month} />
                        <SectionRow variant="column" label={t("questionnaire.fields.resumeSubmittedBefore")} value={<YesNo value={job.submitted_resume_before} />} />
                        <SectionRow variant="column" label={t("questionnaire.fields.interviewedBefore")} value={<YesNo value={job.interviewed_before} />} />
                        <SectionRow variant="column" label={t("questionnaire.fields.currentlyEmployed")} value={<YesNo value={job.currently_employed} />} />
                        <SectionRow variant="column" label={t("questionnaire.fields.availableStartDate")} value={toPersianDate(job.available_start_date)} />
                        <SectionRow variant="column" label={t("questionnaire.fields.preferredWorkplace")} value={preferredWorkplaceLabels} />
                        <SectionRow variant="column" label={t("questionnaire.fields.jobPriority1")} value={job.job_priority_1} />
                        <SectionRow variant="column" label={t("questionnaire.fields.jobPriority2")} value={job.job_priority_2} />
                    </div>
                    <div className="mt-4 pt-4 border-t">
                        <SectionRow variant="column" label={t("questionnaire.fields.otherInformation")} value={job.other_information} />
                    </div>
                    <QuestionnaireDocumentPreview
                        documents={docsForStep(7)}
                        variant="compact"
                        className="mt-4 pt-4 border-t"
                    />
                </CardContent>
            </Card>

            {/* ── همه مدارک بارگذاری شده ── */}
            {hasAnyDoc && (
                <Card>
                    <CardHeader>
                        <CardTitle>{t("questionnaire.review.allDocuments")}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <DocumentViewer documents={documents} />
                    </CardContent>
                </Card>
            )}

            {/* ── وضعیت تأیید ── */}
            <Card>
                <CardHeader>
                    <CardTitle>{t("questionnaire.review.verificationTitle")}</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <SectionRow
                            variant="column"
                            label={t("questionnaire.fields.email")}
                            value={
                                questionnaire?.email_verified ? (
                                    <span className="text-green-600 font-medium">{t("questionnaire.fields.verified")}</span>
                                ) : (
                                    <span className="text-muted-foreground">{t("questionnaire.fields.unverified")}</span>
                                )
                            }
                        />
                        <SectionRow
                            variant="column"
                            label={t("questionnaire.fields.mobile")}
                            value={
                                questionnaire?.mobile_verified ? (
                                    <span className="text-green-600 font-medium">{t("questionnaire.fields.verified")}</span>
                                ) : (
                                    <span className="text-muted-foreground">{t("questionnaire.fields.unverified")}</span>
                                )
                            }
                        />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
