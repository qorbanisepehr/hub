import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { SectionRow } from "@/components/shared/section-row";
import { SectionRepeaterTable } from "@/components/shared/section-repeater-table";
import { SectionCard } from "./section-card";
import { boolLabel } from "./shared";
import { useOptionLabel } from "./use-option-label";
import { t } from "@/lib/i18n";

type AdditionalInfoViewProps = {
    data: Record<string, unknown>;
    title?: string;
    action?: ReactNode;
    extra?: ReactNode;
};

export function AdditionalInfoView({
    data,
    title = t("employees.sections.additional"),
    action,
    extra,
}: AdditionalInfoViewProps) {
    const physicalConditionLabel = useOptionLabel("physical_condition", data.physical_condition as string);
    const disabilityTypeLabel = useOptionLabel("disability_type", data.disability_type as string);

    return (
        <SectionCard title={title} action={action}>
            <div className="space-y-6">
                <SectionRepeaterTable
                    items={data.references}
                    emptyLabel={t("employees.profileViews.additional.referencesEmpty")}
                    columns={[
                        { label: t("employees.profileViews.additional.fullName"), render: (i) => i.full_name },
                        { label: t("employees.profileViews.additional.relationship"), render: (i) => i.relationship },
                        {
                            label: t("employees.profileViews.additional.workplacePhone"),
                            render: (i) => i.workplace_phone,
                        },
                    ]}
                />
                <div className="grid gap-6 md:grid-cols-2">
                    <Card className="border-0 shadow-none">
                        <CardContent className="divide-y p-0">
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.chronicDisease")}
                                value={boolLabel(data.has_chronic_disease)}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.chronicDiseaseNotes")}
                                value={data.chronic_disease_description}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.majorSurgery")}
                                value={boolLabel(data.has_major_surgery)}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.surgeryNotes")}
                                value={data.major_surgery_description}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.disability")}
                                value={boolLabel(data.has_disability)}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.disabilityType")}
                                value={disabilityTypeLabel}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.disabilityNotes")}
                                value={data.disability_description}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.physicalCondition")}
                                value={physicalConditionLabel}
                            />
                        </CardContent>
                    </Card>
                    <Card className="border-0 shadow-none">
                        <CardContent className="divide-y p-0">
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.criminalRecord")}
                                value={boolLabel(data.has_criminal_record)}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.criminalRecordNotes")}
                                value={data.criminal_record_description}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.travelReady")}
                                value={boolLabel(data.can_travel)}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.travelNotes")}
                                value={data.travel_description}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.motivation")}
                                value={data.reason_for_joining}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.familiarity")}
                                value={data.company_introduction_method}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.interests")}
                                value={data.hobbies}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.additional.strengths")}
                                value={data.strengths_and_improvements}
                            />
                        </CardContent>
                    </Card>
                </div>
            </div>
            {extra}
        </SectionCard>
    );
}
