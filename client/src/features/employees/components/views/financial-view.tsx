import type { ReactNode } from "react";
import { SectionRepeaterTable } from "@/components/shared/section-repeater-table";
import { SectionCard } from "@/components/section-views/section-card";
import type { Employee } from "@/features/employees/types";
import { useEmployeeDocuments } from "@/features/employees/hooks/use-employee-documents";
import { DocumentFileItem } from "@/components/documents";
import {
    DOC_CATEGORY_SLUGS,
} from "@/components/documents/constants";
import { formatCardNumber, formatIban } from "@/lib/formatters";
import { t } from "@/lib/i18n";

type BankAccountRow = {
    bank_name?: string;
    account_number?: string;
    card_number?: string;
    shaba_number?: string;
};

type FinancialViewProps = {
    employee: Employee;
    data?: Record<string, unknown>;
    title?: string;
    action?: ReactNode;
    extra?: ReactNode;
};

const FINANCIAL_DOC_SLUGS = [
    DOC_CATEGORY_SLUGS.PAYSLIP,
    DOC_CATEGORY_SLUGS.SALARY_DEDUCTION_LETTER,
    DOC_CATEGORY_SLUGS.SALARY_DECREE,
    DOC_CATEGORY_SLUGS.INITIAL_SALARY,
    DOC_CATEGORY_SLUGS.SALARY_CHANGE,
    DOC_CATEGORY_SLUGS.FINANCIAL_AFFIDAVIT,
];

export function FinancialView({
    employee,
    data,
    title = t("employees.sections.financial"),
    action,
    extra,
}: FinancialViewProps) {
    const section = data ?? (employee.section_financial ?? {});
    const accounts = Array.isArray(section.bank_accounts)
        ? (section.bank_accounts as BankAccountRow[])
        : [];

    const { getDocumentsBySlug } = useEmployeeDocuments(employee.id);
    const documents = FINANCIAL_DOC_SLUGS.flatMap((slug) =>
        getDocumentsBySlug(slug),
    );

    return (
        <SectionCard title={title} action={action}>
            <SectionRepeaterTable
                items={accounts}
                emptyLabel={t("employees.financial.accountsEmptyView")}
                columns={[
                    { label: t("employees.fields.bank"), render: (i) => i.bank_name },
                    { label: t("employees.fields.accountNumber"), render: (i) => i.account_number },
                    {
                        label: t("employees.fields.cardNumber"),
                        render: (i) =>
                            formatCardNumber(
                                typeof i.card_number === "string"
                                    ? i.card_number
                                    : null,
                            ),
                    },
                    {
                        label: t("employees.fields.shebaNumber"),
                        render: (i) =>
                            formatIban(
                                typeof i.shaba_number === "string"
                                    ? i.shaba_number
                                    : null,
                            ),
                    },
                ]}
            />

            <div className="space-y-3">
                <h3 className="text-sm font-medium">{t("employees.financial.docsTitle")}</h3>

                {documents.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        {t("employees.financial.docsEmptyView")}
                    </p>
                ) : (
                    <div className="flex flex-wrap gap-4">
                        {documents.map((document) => (
                            <DocumentFileItem
                                key={document.usage_id}
                                uuid={String(employee.id)}
                                entity="employees"
                                doc={document}
                                layout="compact"
                                thumbnailSize="size-20"
                                actionsEnabled={false}
                                label={document.structure_name}
                            />
                        ))}
                    </div>
                )}
            </div>
            {extra}
        </SectionCard>
    );
}