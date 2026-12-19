import type { ReactNode } from "react";

import { MissingDocsBadge } from "@/components/documents";
import { RepeaterAttachmentCell } from "@/components/forms/repeater-attachment-cell";
import type { MissingRowDoc } from "@/features/documents/docs-feedback";
import { Card, CardContent } from "@/components/ui/card";
import { SectionRow } from "@/components/shared/section-row";
import { SectionRepeaterTable } from "@/components/shared/section-repeater-table";
import { SectionCard } from "./section-card";
import { boolLabel, dateValue } from "./shared";
import {
    useOptionLabelResolver,
} from "./use-option-label";

import type { EntityDocument } from "@/hooks/use-entity-documents";
import { t } from "@/lib/i18n";

type EducationViewProps = {
    data: Record<string, unknown>;
    title?: string;
    action?: ReactNode;
    extra?: ReactNode;
    /**
     * Per-row incomplete-document resolver (e.g. from useRowDocsFeedback).
     * When provided, a «وضعیت مدارک» column shows a badge per row.
     */
    missingFor?: (index: number) => MissingRowDoc[];
    /**
     * Per-row degree-page documents (e.g. from getDocumentsBySlug with the
     * `edu-{index}` placement). When provided, a «پیوست» column shows each
     * row's uploads as clickable preview thumbnails.
     */
    docsFor?: (index: number) => EntityDocument[];
};

export function EducationView({
    data,
    title = t("employees.sections.education"),
    action,
    extra,
    missingFor,
    docsFor,
}: EducationViewProps) {
    const education = data;
    const isStudent = Boolean(education.is_student);
    const degreeLabel = useOptionLabelResolver("degree");
    const universityLabel = useOptionLabelResolver("university");

    return (
        <SectionCard title={title} action={action}>
            <div className="space-y-6">
                <SectionRepeaterTable
                    items={education.education_records}
                    emptyLabel={t("employees.profileViews.education.empty")}
                    columns={[
                        { label: t("employees.profileViews.education.degree"), render: (i) => degreeLabel(i.degree as string | undefined) },
                        { label: t("employees.profileViews.education.field"), render: (i) => i.field },
                        { label: t("employees.profileViews.education.orientation"), render: (i) => i.orientation },
                        { label: t("employees.profileViews.education.university"), render: (i) => universityLabel(i.institution as string | undefined) },
                        { label: t("employees.profileViews.education.location"), render: (i) => i.location },
                        { label: t("employees.fields.fromDate"), render: (i) => dateValue(i.from) },
                        { label: t("employees.fields.toDate"), render: (i) => dateValue(i.to) },
                        {
                            label: t("employees.profileViews.education.graduationDate"),
                            render: (i) => dateValue(i.graduation_date),
                        },
                        { label: t("employees.profileViews.education.gpa"), render: (i) => i.gpa },
                        { label: t("employees.profileViews.education.thesis"), render: (i) => i.thesis_title },
                        ...(docsFor
                            ? [
                                  {
                                      label: t("employees.fields.attachment"),
                                      render: (_i: Record<string, unknown>, index: number) => (
                                          <RepeaterAttachmentCell
                                              docs={docsFor(index)}
                                              enablePreview
                                          />
                                      ),
                                  },
                              ]
                            : []),
                        ...(missingFor
                            ? [
                                  {
                                      label: t("employees.profileViews.education.docsStatus"),
                                      render: (_i: Record<string, unknown>, index: number) => (
                                          <MissingDocsBadge
                                              missing={missingFor(index)}
                                          />
                                      ),
                                  },
                              ]
                            : []),
                    ]}
                />
                {isStudent && (
                    <div className="rounded-lg border p-4">
                        <p className="text-sm font-medium mb-3">
                            {t("employees.profileViews.education.studentStatus")}
                        </p>
                        <div className="grid gap-6 md:grid-cols-2">
                            <Card className="border-0 shadow-none">
                                <CardContent className="divide-y p-0">
                                    <SectionRow
                                        hideEmpty
                                        label={t("employees.profileViews.education.studentLevel")}
                                        value={degreeLabel(education.student_degree as string | undefined)}
                                    />
                                    <SectionRow
                                        hideEmpty
                                        label={t("employees.profileViews.education.studentField")}
                                        value={education.student_field}
                                    />
                                    <SectionRow
                                        hideEmpty
                                        label={t("employees.profileViews.education.university")}
                                        value={universityLabel(education.student_university as string | undefined)}
                                    />
                                    <SectionRow
                                        hideEmpty
                                        label={t("employees.profileViews.education.country")}
                                        value={education.student_country}
                                    />
                                    <SectionRow
                                        hideEmpty
                                        label={t("employees.profileViews.contact.city")}
                                        value={education.student_city}
                                    />
                                </CardContent>
                            </Card>
                            <Card className="border-0 shadow-none">
                                <CardContent className="divide-y p-0">
                                    <SectionRow
                                        hideEmpty
                                        label={t("employees.profileViews.education.currentTerm")}
                                        value={education.student_semester}
                                    />
                                    <SectionRow
                                        hideEmpty
                                        label={t("employees.profileViews.education.passedUnits")}
                                        value={education.passed_units}
                                    />
                                    <SectionRow
                                        hideEmpty
                                        label={t("employees.profileViews.education.remainingUnits")}
                                        value={education.remaining_units}
                                    />
                                    <SectionRow
                                        hideEmpty
                                        label={t("employees.profileViews.education.gpa")}
                                        value={education.student_gpa}
                                    />
                                    <SectionRow
                                        hideEmpty
                                        label={t("employees.fields.startDate")}
                                        value={dateValue(education.study_start)}
                                    />
                                    <SectionRow
                                        hideEmpty
                                        label={t("employees.profileViews.education.expectedGraduation")}
                                        value={dateValue(
                                            education.expected_graduation,
                                        )}
                                    />
                                </CardContent>
                            </Card>
                        </div>
                        <div className="mt-4">
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.education.thesisDefense")}
                                value={boolLabel(education.thesis_submitted)}
                            />
                        </div>
                        <SectionRow
                            hideEmpty
                            label={t("employees.profileViews.education.thesisTitle")}
                            value={education.student_thesis_title}
                        />
                        <SectionRow
                            hideEmpty
                            label={t("employees.profileViews.education.freeDaysPerWeek")}
                            value={education.free_days_per_week}
                        />
                    </div>
                )}
                <SectionRow
                    hideEmpty
                    label={t("employees.profileViews.education.notes")}
                    value={education.education_description}
                />
            </div>
            {extra}
        </SectionCard>
    );
}
