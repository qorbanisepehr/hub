import type { ReactNode } from "react";

import { SectionRow } from "@/components/shared/section-row";
import { SectionRepeaterTable } from "@/components/shared/section-repeater-table";
import { SectionCard } from "./section-card";
import { t } from "@/lib/i18n";

type TrainingViewProps = {
    data: Record<string, unknown>;
    title?: string;
    action?: ReactNode;
    extra?: ReactNode;
};

export function TrainingView({
    data,
    title = t("employees.profileViews.trainingTitle"),
    action,
    extra,
}: TrainingViewProps) {
    return (
        <SectionCard title={title} action={action}>
            <div className="space-y-6">
                <div>
                    <p className="text-sm font-medium mb-2">
                        {t("employees.profileViews.training.courses")}
                    </p>
                    <SectionRepeaterTable
                        items={data.training_courses}
                        emptyLabel={t("employees.profileViews.training.coursesEmpty")}
                        columns={[
                            { label: t("employees.profileViews.training.courseName"), render: (i) => i.course_name },
                            { label: t("employees.fields.duration"), render: (i) => i.duration },
                            { label: t("employees.profileViews.training.institution"), render: (i) => i.institution },
                            { label: t("employees.profileViews.training.evaluation"), render: (i) => i.evaluation },
                        ]}
                    />
                </div>
                <SectionRow
                    hideEmpty
                    label={t("employees.profileViews.training.memberships")}
                    value={data.professional_memberships}
                />
                <div>
                    <p className="text-sm font-medium mb-2">
                        {t("employees.profileViews.training.researches")}
                    </p>
                    <SectionRepeaterTable
                        items={data.researches}
                        emptyLabel={t("employees.profileViews.training.researchesEmpty")}
                        columns={[
                            { label: t("employees.profileViews.title"), render: (i) => i.title },
                            { label: t("employees.profileViews.training.type"), render: (i) => i.type },
                            { label: t("employees.profileViews.training.year"), render: (i) => i.year },
                        ]}
                    />
                </div>
            </div>
            {extra}
        </SectionCard>
    );
}
