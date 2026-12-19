import type { ReactNode } from "react";

import { RepeaterAttachmentCell } from "@/components/forms/repeater-attachment-cell";
import type { EntityDocument } from "@/hooks/use-entity-documents";
import { SectionRow } from "@/components/shared/section-row";
import { SectionRepeaterTable } from "@/components/shared/section-repeater-table";
import { SectionCard } from "./section-card";
import { boolLabel, dateValue } from "./shared";
import { t } from "@/lib/i18n";

type WorkExperienceViewProps = {
    data: Record<string, unknown>;
    title?: string;
    action?: ReactNode;
    extra?: ReactNode;
    /**
     * Per-row employment-certificate documents (e.g. from getDocumentsBySlug
     * with the `work-{index}` placement). When provided, a «پیوست» column
     * shows each row's uploads as clickable preview thumbnails.
     */
    docsFor?: (index: number) => EntityDocument[];
};

export function WorkExperienceView({
    data,
    title = t("employees.sections.workHistory"),
    action,
    extra,
    docsFor,
}: WorkExperienceViewProps) {
    return (
        <SectionCard title={title} action={action}>
            <div className="space-y-6">
                <SectionRepeaterTable
                    items={data.work_experiences}
                    emptyLabel={t("employees.profileViews.work.empty")}
                    columns={[
                        { label: t("employees.profileViews.work.company"), render: (i) => i.company },
                        { label: t("employees.profileViews.work.position"), render: (i) => i.position },
                        { label: t("employees.profileViews.work.industry"), render: (i) => i.industry },
                        { label: t("employees.profileViews.work.workplace"), render: (i) => i.location },
                        { label: t("employees.fields.fromDate"), render: (i) => dateValue(i.from) },
                        { label: t("employees.fields.toDate"), render: (i) => dateValue(i.to) },
                        {
                            label: t("employees.profileViews.work.contractType"),
                            render: (i) => i.contract_type,
                        },
                        {
                            label: t("employees.profileViews.work.lastSalary"),
                            render: (i) => i.last_salary,
                        },
                        {
                            label: t("employees.profileViews.work.leaveReason"),
                            render: (i) => i.leave_reason,
                        },
                        { label: t("employees.profileViews.work.manager"), render: (i) => i.manager_name },
                        { label: t("employees.fields.phone"), render: (i) => i.phone },
                        ...(docsFor
                            ? [
                                  {
                                      label: t("employees.fields.attachment"),
                                      render: (
                                          _i: Record<string, unknown>,
                                          index: number,
                                      ) => (
                                          <RepeaterAttachmentCell
                                              docs={docsFor(index)}
                                              enablePreview
                                          />
                                      ),
                                  },
                              ]
                            : []),
                    ]}
                />
                <SectionRow
                    hideEmpty
                    label={t("employees.profileViews.work.achievements")}
                    value={data.achievements}
                />
                <SectionRow
                    hideEmpty
                    label={t("employees.profileViews.work.mayContactManagers")}
                    value={boolLabel(data.allow_contact_previous_managers)}
                />
                <SectionRow
                    hideEmpty
                    label={t("employees.profileViews.work.contactLimitationNotes")}
                    value={data.contact_restriction_description}
                />
            </div>
            {extra}
        </SectionCard>
    );
}
