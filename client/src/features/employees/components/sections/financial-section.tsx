import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormRepeater } from "@/components/forms/form-repeater";
import { FormTextField } from "@/components/forms/form-fields";
import { FormCardNumberField, FormAccountNumberField, FormIbanField } from "@/components/forms/form-number-fields";
import type { TableColumn } from "@/components/forms/form-repeater";
import { optionalCardNumber, optionalIban } from "@/lib/field-rules";
import { t } from "@/lib/i18n";
import { zodFieldValidators } from "@/lib/validation-helpers";
import type { EmployeeFormApi } from "@/features/employees/types";

type SectionProps = {
    form: EmployeeFormApi;
    uuid: string;
    /** Called after repeater add/edit/delete to persist the section */
    onPersist?: () => void;
};

const ACCOUNT_COLUMNS: TableColumn[] = [
    { key: "bank_name", label: t("employees.fields.bank") },
    { key: "account_number", label: t("employees.fields.accountNumber") },
    { key: "card_number", label: t("employees.fields.cardNumber") },
];

/**
 * Financial (اطلاعات مالی) section. Repeatable bank accounts. The financial
 * documents live in the standalone documents step under the `financial`
 * categories.
 */
export function FinancialSection({ form, onPersist }: SectionProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("employees.sections.financial")}</CardTitle>
            </CardHeader>

            <CardContent className="space-y-6">
                <form.Field name="financial.bank_accounts">
                    {(field) => (
                        <FormRepeater
                            defaultMode="table"
                            field={field}
                            label={t("employees.financial.accounts")}
                            columns={ACCOUNT_COLUMNS}
                            emptyMessage={t("employees.financial.accountsEmpty")}
                            onPersist={onPersist}
                            getSummary={(item) => ({
                                bank_name: item.bank_name,
                                account_number: item.account_number,
                                card_number: item.card_number,
                            })}
                            renderItem={(index) => (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <form.Field
                                        name={`financial.bank_accounts.${index}.bank_name`}
                                    >
                                        {(f) => (
                                            <FormTextField
                                                field={f}
                                                label={t("employees.fields.bankName")}
                                            />
                                        )}
                                    </form.Field>

                                    <form.Field
                                        name={`financial.bank_accounts.${index}.account_number`}
                                    >
                                        {(f) => (
                                            <FormAccountNumberField
                                                field={f}
                                                label={t("employees.fields.accountNumber")}
                                                placeholder={t("employees.fields.accountNumber")}
                                            />
                                        )}
                                    </form.Field>

                                    <form.Field
                                        name={`financial.bank_accounts.${index}.card_number`}
                                        validators={zodFieldValidators(
                                            optionalCardNumber(),
                                        )}
                                    >
                                        {(f) => (
                                            <FormCardNumberField
                                                field={f}
                                                label={t("employees.fields.cardNumber")}
                                            />
                                        )}
                                    </form.Field>

                                    <form.Field
                                        name={`financial.bank_accounts.${index}.shaba_number`}
                                        validators={zodFieldValidators(
                                            optionalIban(),
                                        )}
                                    >
                                        {(f) => (
                                            <FormIbanField
                                                field={f}
                                                label={t("employees.fields.shebaNumber")}
                                            />
                                        )}
                                    </form.Field>
                                </div>
                            )}
                        />
                    )}
                </form.Field>
            </CardContent>
        </Card>
    );
}
