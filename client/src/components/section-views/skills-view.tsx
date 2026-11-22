import type { ReactNode } from "react";

import { SectionRepeaterTable } from "@/components/shared/section-repeater-table";
import { SectionCard } from "./section-card";
import { asRecord, dateValue } from "./shared";
import { useFormOptionsByGroup } from "@/features/form-options/hooks/use-form-options";
import { t } from "@/lib/i18n";

type SkillsViewProps = {
    data: Record<string, unknown>;
    title?: string;
    action?: ReactNode;
    extra?: ReactNode;
};

export function SkillsView({
    data,
    title = t("employees.sections.skills"),
    action,
    extra,
}: SkillsViewProps) {
    const software = asRecord(data.software_skills);
    const specialSkills = Array.isArray(data.special_skills)
        ? data.special_skills.filter(
              (skill): skill is string =>
                  typeof skill === "string" && skill.trim() !== "",
          )
        : [];
    const { data: languageOptions } = useFormOptionsByGroup("language");
    const languageLabel = (value: unknown) => {
        const str = String(value ?? "");
        return languageOptions?.find((o) => o.value === str)?.label ?? str;
    };

    return (
        <SectionCard title={title} action={action}>
            <div className="space-y-6">
                <div>
                    <p className="text-sm font-medium mb-2">
                        {t("employees.profileViews.skills.languages")}
                    </p>
                    <SectionRepeaterTable
                        items={data.languages}
                        emptyLabel={t("employees.profileViews.skills.languagesEmpty")}
                        columns={[
                            { label: t("employees.profileViews.skills.language"), render: (i) => languageLabel(i.language) },
                            { label: t("employees.profileViews.skills.reading"), render: (i) => i.reading },
                            { label: t("employees.profileViews.skills.writing"), render: (i) => i.writing },
                            { label: t("employees.profileViews.skills.speaking"), render: (i) => i.speaking },
                            {
                                label: t("employees.profileViews.skills.comprehension"),
                                render: (i) => i.comprehension,
                            },
                        ]}
                    />
                </div>
                <div>
                    <p className="text-sm font-medium mb-2">
                        {t("employees.profileViews.skills.certificates")}
                    </p>
                    <SectionRepeaterTable
                        items={data.certificates}
                        emptyLabel={t("employees.profileViews.skills.certificatesEmpty")}
                        columns={[
                            { label: t("employees.profileViews.title"), render: (i) => i.title },
                            {
                                label: t("employees.profileViews.skills.validUntil"),
                                render: (i) => dateValue(i.expire_at),
                            },
                        ]}
                    />
                </div>
                {specialSkills.length > 0 && (
                    <div>
                        <p className="text-sm font-medium mb-2">
                            {t("employees.profileViews.skills.specialSkills")}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {specialSkills.map((skill, index) => (
                                <span
                                    // oxlint-disable-next-line react/no-array-index-key -- static badge list of strings; value is not unique
                                    key={index}
                                    className="rounded-md bg-muted px-2 py-1 text-sm"
                                >
                                    {skill}
                                </span>
                            ))}
                        </div>
                    </div>
                )}
                <div>
                    <p className="text-sm font-medium mb-2">
                        {t("employees.profileViews.skills.softwareSkills")}
                    </p>
                    <SectionRepeaterTable
                        items={software.specialized}
                        emptyLabel={t("employees.profileViews.skills.softwareEmpty")}
                        columns={[
                            { label: t("employees.profileViews.skills.name"), render: (i) => i.name },
                            { label: t("employees.profileViews.skills.level"), render: (i) => i.level },
                        ]}
                    />
                </div>
                <div>
                    <p className="text-sm font-medium mb-2">
                        {t("employees.profileViews.skills.generalSoftwareSkills")}
                    </p>
                    <SectionRepeaterTable
                        items={software.general}
                        emptyLabel={t("employees.profileViews.skills.generalEmpty")}
                        columns={[
                            { label: t("employees.profileViews.skills.name"), render: (i) => i.name },
                            { label: t("employees.profileViews.skills.level"), render: (i) => i.level },
                        ]}
                    />
                </div>
            </div>
            {extra}
        </SectionCard>
    );
}
