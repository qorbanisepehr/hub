import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormDatePicker } from "@/components/forms/form-fields";
import { FormRepeater } from "@/components/forms/form-repeater";
import type { TableColumn } from "@/components/forms/form-repeater";
import { FileUploadField } from "@/components/documents";
import { repeaterAttachmentColumn } from "@/components/forms/repeater-attachment-cell";
import { useEntityDocuments } from "@/hooks/use-entity-documents";
import { toPersianDateRange, toPersianDayCount } from "@/lib/date-format";
import {
    DOC_CATEGORY_SLUGS,
} from "@/components/documents/constants";
import { t } from "@/lib/i18n";
import type { EmployeeFormApi } from "@/features/employees/types";

type SectionProps = {
    form: EmployeeFormApi;
    uuid: string;
    /** Called after repeater add/edit/delete to persist the section */
    onPersist?: () => void;
};

/** Row title from the contract period, e.g. «۱۴۰۲/۰۳/۱۱ — ۱۴۰۳/۰۳/۱۰». */
function contractRowTitle(item: Record<string, unknown>): string {
    return toPersianDateRange(
        item.start_date as string | undefined,
        item.end_date as string | undefined,
        t("employees.docs.contract"),
    );
}

/** Days of the contract, shown beside the period when both ends exist. */
function contractPeriodDays(item: Record<string, unknown>): string | null {
    return toPersianDayCount(
        item.start_date as string | undefined,
        item.end_date as string | undefined,
    );
}

/**
 * Contracts (قراردادها) section. Each row holds a contract start/end period
 * and its own document group at `con-{index}` under the `contract` category
 * (per-row scans, capped at 5).
 */
export function ContractsSection({ form, uuid, onPersist }: SectionProps) {
    const { getDocumentsBySlug } = useEntityDocuments("employees", uuid);

    const columns: TableColumn[] = [
        { key: "start_date", label: t("employees.fields.fromDate"), type: "date" },
        { key: "end_date", label: t("employees.fields.toDate"), type: "date" },
        repeaterAttachmentColumn({
            categorySlug: DOC_CATEGORY_SLUGS.CONTRACT,
            fieldKeyPrefix: "con-",
            getDocumentsBySlug,
            enablePreview: true,
        }),
    ];

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("employees.sections.contracts")}</CardTitle>
            </CardHeader>

            <CardContent className="space-y-6">
                <form.Field name="contracts.contracts">
                    {(field) => (
                        <FormRepeater
                            defaultMode="table"
                            field={field}
                            label={t("employees.sections.contracts")}
                            columns={columns}
                            emptyMessage={t("employees.contracts.rowsEmpty")}
                            onPersist={onPersist}
                            getSummary={(item) => ({
                                start_date: item.start_date,
                                end_date: item.end_date,
                            })}
                            renderHeader={(item) => {
                                const days = contractPeriodDays(item);

                                return (
                                    <span className="flex flex-wrap items-center gap-2 font-medium">
                                        {contractRowTitle(item)}
                                        {days ? (
                                            <span className="text-xs font-normal text-muted-foreground">
                                                ({days})
                                            </span>
                                        ) : null}
                                    </span>
                                );
                            }}
                            renderItem={(index) => (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <form.Field
                                            name={`contracts.contracts.${index}.start_date`}
                                        >
                                            {(f) => (
                                                <FormDatePicker
                                                    field={f}
                                                    label={t("employees.fields.startDate")}
                                                />
                                            )}
                                        </form.Field>

                                        <form.Field
                                            name={`contracts.contracts.${index}.end_date`}
                                        >
                                            {(f) => (
                                                <FormDatePicker
                                                    field={f}
                                                    label={t("employees.fields.endDate")}
                                                />
                                            )}
                                        </form.Field>
                                    </div>

                                    <FileUploadField
                                        uuid={uuid}
                                        entity="employees"
                                        categorySlug={
                                            DOC_CATEGORY_SLUGS.CONTRACT
                                        }
                                        label={t("employees.contracts.scan")}
                                        variant="default"
                                        multiple
                                        maxFiles={5}
                                        fieldKey={`con-${index}`}
                                        sectionKey="contracts"
                                        accept="application/pdf,image/jpeg,image/png,image/webp"
                                    />
                                </div>
                            )}
                        />
                    )}
                </form.Field>
            </CardContent>
        </Card>
    );
}
