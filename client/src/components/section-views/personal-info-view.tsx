import type { ReactNode } from "react";

import { SectionRow } from "@/components/shared/section-row";
import { SectionCard } from "./section-card";
import { asRecord, dateValue, stringValue } from "./shared";
import { useOptionLabel, usePlaceLabel } from "./use-option-label";
import { t } from "@/lib/i18n";

type PersonalInfoViewProps = {
    data: Record<string, unknown>;
    title?: string;
    action?: ReactNode;
    extra?: ReactNode;
    topRight?: ReactNode;
};

export function PersonalInfoView({
    data,
    title = t("employees.profileViews.personalTitle"),
    action,
    extra,
    topRight,
}: PersonalInfoViewProps) {
    const military = asRecord(data.military_status);
    const genderLabel = useOptionLabel("gender", data.gender as string);
    const maritalLabel = useOptionLabel("marital_status", data.marital_status as string);
    const religionLabel = useOptionLabel("religion", data.religion as string);
    const sectLabel = useOptionLabel("religion_sect", data.religion_sect as string);
    const bloodLabel = useOptionLabel("blood_group", data.blood_group as string);
    const spouseLabel = useOptionLabel("spouse_employment_status", data.spouse_employment_status as string);
    const militaryStatusLabel = useOptionLabel("military_status", military.status as string);
    const birthPlaceLabel = usePlaceLabel(data.birth_place as string);
    const englishName = [
        stringValue(data.first_name_en),
        stringValue(data.last_name_en),
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <SectionCard title={title} action={action}>
            <div className="flex flex-col gap-4 md:flex-row">
                <div className="flex-1 divide-y">
                    <SectionRow hideEmpty label={t("employees.fields.firstName")} value={data.first_name} />
                    <SectionRow
                        hideEmpty
                        label={t("employees.fields.lastName")}
                        value={data.last_name}
                    />
                    <SectionRow
                        hideEmpty
                        label={t("employees.fields.nationalId")}
                        value={data.id_number}
                    />
                    <SectionRow hideEmpty label={t("employees.fields.gender")} value={genderLabel} />
                    <SectionRow
                        hideEmpty
                        label={t("employees.fields.birthDate")}
                        value={dateValue(data.birth_date)}
                    />
                    <SectionRow
                        hideEmpty
                        label={t("employees.profileViews.personal.maritalStatus")}
                        value={maritalLabel}
                    />
                    <SectionRow
                        hideEmpty
                        label={t("employees.profileViews.personal.englishName")}
                        value={englishName}
                    />
                    <SectionRow
                        hideEmpty
                        label={t("employees.profileViews.personal.birthPlace")}
                        value={birthPlaceLabel}
                    />
                    <SectionRow
                        hideEmpty
                        label={t("employees.profileViews.personal.idNumber")}
                        value={data.birth_certificate_number}
                    />
                    <SectionRow
                        hideEmpty
                        label={t("employees.profileViews.personal.fatherName")}
                        value={data.father_name}
                    />
                    <SectionRow hideEmpty label={t("employees.profileViews.personal.religion")} value={religionLabel} />
                    <SectionRow
                        hideEmpty
                        label={t("employees.profileViews.personal.sect")}
                        value={sectLabel}
                    />
                    <SectionRow
                        hideEmpty
                        label={t("employees.profileViews.personal.bloodGroup")}
                        value={bloodLabel}
                    />
                    <SectionRow
                        hideEmpty
                        label={t("employees.profileViews.personal.dependentsCount")}
                        value={data.dependents_count}
                    />
                    <SectionRow
                        hideEmpty
                        label={t("employees.profileViews.personal.childrenCount")}
                        value={data.children_count}
                    />
                    <SectionRow
                        hideEmpty
                        label={t("employees.profileViews.personal.spouseEmployment")}
                        value={spouseLabel}
                    />
                    {stringValue(data.spouse_employment_status) && (
                        <SectionRow
                            hideEmpty
                            label={t("employees.profileViews.personal.spouseJob")}
                            value={data.spouse_job}
                        />
                    )}
                </div>
                {topRight}
            </div>
            {stringValue(military.status) && (
                <SectionCard
                    title={t("employees.profileViews.personal.militaryTitle")}
                    className="mt-4"
                >
                    <div className="flex flex-col gap-4 md:flex-row">
                        <div className="flex-1 divide-y">
                            <SectionRow
                                hideEmpty
                                label={t("employees.fields.status")}
                                value={militaryStatusLabel}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.profileViews.personal.servicePlace")}
                                value={military.organization}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.fields.fromDate")}
                                value={dateValue(military.from)}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.fields.toDate")}
                                value={dateValue(military.to)}
                            />
                            <SectionRow
                                hideEmpty
                                label={t("employees.fields.description")}
                                value={military.reason}
                            />
                        </div>
                    </div>
                </SectionCard>
            )}
            {extra}
        </SectionCard>
    );
}
