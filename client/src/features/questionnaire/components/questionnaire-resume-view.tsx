import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionRow } from "@/components/shared/section-row";
import { SectionCard } from "@/components/section-views/section-card";
import { PersonalInfoView } from "@/components/section-views/personal-info-view";
import { ContactInfoView } from "@/components/section-views/contact-info-view";
import { EducationView } from "@/components/section-views/education-view";
import { WorkExperienceView } from "@/components/section-views/work-experience-view";
import { SkillsView } from "@/components/section-views/skills-view";
import { TrainingView } from "@/components/section-views/training-view";
import { AdditionalInfoView } from "@/components/section-views/additional-info-view";
import { useOptionLabel, useOptionLabels } from "@/components/section-views/use-option-label";
import type {
    Questionnaire,
} from "@/features/questionnaire/types";
import { toPersianDate } from "@/lib/date-format";
import { t } from "@/lib/i18n";

function YesNo({ value }: { value: boolean | undefined }) {
    return <span>{value ? t("questionnaire.fields.yes") : t("questionnaire.fields.no")}</span>;
}

/**
 * Read-only rendering of a submitted questionnaire for the management
 * detail page — mirrors the candidate's review summary, but with no edit
 * buttons and no candidate-grant document previews (the printable
 * document endpoint renders those server-side).
 */
export function QuestionnaireResumeView({ questionnaire }: { questionnaire: Questionnaire }) {
    const personal: Record<string, unknown> = {
        ...questionnaire.personal_info,
        first_name: questionnaire.first_name,
        last_name: questionnaire.last_name,
    };
    const contact: Record<string, unknown> = {
        ...questionnaire.contact_info,
        email: questionnaire.email,
        mobile: questionnaire.mobile,
    };
    const job: Record<string, unknown> = { ...questionnaire.job_request };
    const education: Record<string, unknown> = { ...questionnaire.education };
    const work: Record<string, unknown> = { ...questionnaire.work_experience };
    const skills: Record<string, unknown> = { ...questionnaire.skills };
    const training: Record<string, unknown> = { ...questionnaire.training };
    const additional: Record<string, unknown> = { ...questionnaire.additional_info };

    const employmentTypeLabel = useOptionLabel("employment_type", job.employment_type as string);
    const preferredWorkplaceLabels = useOptionLabels("preferred_workplace", job.preferred_workplace as string[] | undefined);

    return (
        <div className="space-y-4">
            <PersonalInfoView
                data={personal}
                title={t("questionnaire.steps.personal")}
            />

            <ContactInfoView
                data={contact}
                title={t("questionnaire.steps.contact")}
            />

            <EducationView data={education} title={t("questionnaire.steps.education")} />
            <WorkExperienceView data={work} title={t("questionnaire.steps.workExperience")} />
            <SkillsView data={skills} title={t("questionnaire.steps.skills")} />
            <TrainingView data={training} title={t("questionnaire.steps.training")} />
            <AdditionalInfoView data={additional} title={t("questionnaire.steps.additional")} />

            {/* ── نوع درخواست همکاری ── */}
            <SectionCard title={t("questionnaire.steps.jobRequest")}>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <SectionRow variant="column" label={t("questionnaire.fields.employmentKind")} value={employmentTypeLabel} />
                    <SectionRow variant="column" label={t("questionnaire.fields.expectedMonthlySalary")} value={job.expected_monthly_salary} />
                    <SectionRow variant="column" label={t("questionnaire.fields.expectedHourlySalary")} value={job.expected_hourly_salary} />
                    <SectionRow variant="column" label={t("questionnaire.fields.minimumHoursPerMonth")} value={job.minimum_hours_per_month} />
                    <SectionRow variant="column" label={t("questionnaire.fields.resumeSubmittedBefore")} value={<YesNo value={job.submitted_resume_before as boolean | undefined} />} />
                    <SectionRow variant="column" label={t("questionnaire.fields.interviewedBefore")} value={<YesNo value={job.interviewed_before as boolean | undefined} />} />
                    <SectionRow variant="column" label={t("questionnaire.fields.currentlyEmployed")} value={<YesNo value={job.currently_employed as boolean | undefined} />} />
                    <SectionRow variant="column" label={t("questionnaire.fields.availableStartDate")} value={toPersianDate(job.available_start_date as string | undefined)} />
                    <SectionRow variant="column" label={t("questionnaire.fields.preferredWorkplace")} value={preferredWorkplaceLabels} />
                    <SectionRow variant="column" label={t("questionnaire.fields.jobPriority1")} value={job.job_priority_1} />
                    <SectionRow variant="column" label={t("questionnaire.fields.jobPriority2")} value={job.job_priority_2} />
                </div>
                <div className="mt-4 pt-4 border-t">
                    <SectionRow variant="column" label={t("questionnaire.fields.otherInformation")} value={job.other_information} />
                </div>
            </SectionCard>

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
                                questionnaire.email_verified ? (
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
                                questionnaire.mobile_verified ? (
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