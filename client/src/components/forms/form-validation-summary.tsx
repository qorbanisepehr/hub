import IconAlertTriangle from "@tabler/icons-react/icons/IconAlertTriangle";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { t } from "@/lib/i18n";
import { describeField } from "@/lib/field-labels";
import type { SectionErrorsGroup } from "@/lib/validation-helpers";

type ValidationStep = {
    id: number;
    key: string;
    label: string;
};

type FormValidationSummaryProps = {
    groups: SectionErrorsGroup[];
    docMessages?: string[];
    onNavigateToStep?: (step: number) => void;
    steps?: readonly ValidationStep[];
};

const EMPTY_DOC_MESSAGES: string[] = [];

export function FormValidationSummary({
    groups,
    docMessages = EMPTY_DOC_MESSAGES,
    onNavigateToStep,
    steps,
}: FormValidationSummaryProps) {
    const total =
        groups.reduce(
            (acc, group) =>
                acc + group.items.reduce((sum, item) => sum + item.messages.length, 0),
            0,
        ) + docMessages.length;

    if (total === 0) return null;

    return (
        <Card className="border-destructive/40 bg-destructive/5">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                    <IconAlertTriangle className="size-4 text-destructive" />
                    {t("forms.validationTitle")}
                </CardTitle>
                <span className="text-sm font-medium text-destructive">
                    {t("forms.needsFixCount", {
                        n: total.toLocaleString("fa-IR"),
                    })}
                </span>
            </CardHeader>
            <CardContent className="space-y-4">
                {groups.map((group) => (
                    <div key={group.key} className="space-y-1">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium">{group.label}</p>
                            {steps && onNavigateToStep && (
                                <button
                                    type="button"
                                    className="text-xs text-primary hover:underline"
                                    onClick={() => {
                                        const step = steps.find(
                                            (s) => s.key === group.key,
                                        );
                                        if (step) {
                                            onNavigateToStep(step.id);
                                        }
                                    }}
                                >
                                    {t("common.edit")}
                                </button>
                            )}
                        </div>
                        <ul className="space-y-1 list-disc ms-5 text-sm text-destructive">
                            {group.items.map((item, i) => (
                                // oxlint-disable-next-line react/no-array-index-key -- error list is fully rebuilt from validation state each render
                                <li key={i} className="text-pretty">
                                    <span className="font-medium">
                                        {describeField(item.fieldName)}:
                                    </span>{" "}
                                    {item.messages.join("، ")}
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}

                {docMessages.length > 0 && (
                    <div className="space-y-1">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium">
                                {t("forms.documentUploads")}
                            </p>
                            {steps && onNavigateToStep && (
                                <button
                                    type="button"
                                    className="text-xs text-primary hover:underline"
                                    onClick={() => {
                                        const step = steps.find(
                                            (s) => s.key === "documents",
                                        );
                                        if (step) {
                                            onNavigateToStep(step.id);
                                        }
                                    }}
                                >
                                    {t("common.edit")}
                                </button>
                            )}
                        </div>
                        <ul className="space-y-1 list-disc ms-5 text-sm text-destructive">
                            {docMessages.map((message, i) => (
                                // oxlint-disable-next-line react/no-array-index-key -- error list is fully rebuilt from validation state each render
                                <li key={i}>{message}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
