import type { ReactNode } from "react";
import { SectionRepeaterTable } from "@/components/shared/section-repeater-table";
import { SectionCard } from "@/components/section-views/section-card";
import { dateValue } from "@/components/section-views/shared";
import { toPersianDayCount } from "@/lib/date-format";
import { RepeaterAttachmentCell } from "@/components/forms/repeater-attachment-cell";
import type { Employee } from "@/features/employees/types";
import { useEmployeeDocuments } from "@/features/employees/hooks/use-employee-documents";
import {
    DOC_CATEGORY_SLUGS,
} from "@/components/documents/constants";
import { t } from "@/lib/i18n";

type ContractRow = {
    start_date?: string;
    end_date?: string;
};

type ContractsViewProps = {
    employee: Employee;
    data?: Record<string, unknown>;
    title?: string;
    action?: ReactNode;
    extra?: ReactNode;
};

export function ContractsView({
    employee,
    data,
    title = t("employees.sections.contracts"),
    action,
    extra,
}: ContractsViewProps) {
    const section = data ?? (employee.section_contracts ?? {});
    const contracts = Array.isArray(section.contracts)
        ? (section.contracts as ContractRow[])
        : [];

    const { getDocumentsBySlug } = useEmployeeDocuments(employee.id);

    const rowDocs = (index: number) =>
        getDocumentsBySlug(DOC_CATEGORY_SLUGS.CONTRACT, `con-${index}`);

    return (
        <SectionCard title={title} action={action}>
            <SectionRepeaterTable
                items={contracts}
                emptyLabel={t("employees.contracts.emptyView")}
                columns={[
                    {
                        label: t("employees.fields.fromDate"),
                        render: (item) => dateValue(item.start_date),
                    },
                    {
                        label: t("employees.fields.toDate"),
                        render: (item) => dateValue(item.end_date),
                    },
                    {
                        label: t("employees.fields.duration"),
                        render: (item) => {
                            const row = item as ContractRow;

                            return (
                                toPersianDayCount(
                                    row.start_date,
                                    row.end_date,
                                ) ?? "—"
                            );
                        },
                    },
                    {
                        label: t("employees.fields.attachment"),
                        render: (_item, index) => (
                            <RepeaterAttachmentCell
                                docs={rowDocs(index)}
                                enablePreview
                            />
                        ),
                    },
                ]}
            />
            {extra}
        </SectionCard>
    );
}
