import { Checkbox } from "@/components/ui/checkbox";
import {
    Field,
    FieldContent,
    FieldDescription,
    FieldLabel,
    FieldTitle,
} from "@/components/ui/field";
import { t } from "@/lib/i18n";
import type { SummaryFieldConfig } from "../../summary-copy";
import type { SummaryValue } from "../../summary-read";
import { SummaryValueText } from "./summary-value-text";

/**
 * One field's claim, shown against what the record already says.
 *
 * The stored value is printed rather than hidden behind a toggle, because the
 * decision *is* a comparison and a comparison needs both sides. It is dimmed to
 * make the direction unambiguous: the proposal is what is being read, the
 * stored value is what it would replace.
 */
export function FieldDecisionRow({
    config,
    proposed,
    stored,
    hasStored,
    checked,
    onToggle,
    disabled,
}: {
    config: SummaryFieldConfig;
    proposed: SummaryValue;
    stored: SummaryValue;
    hasStored: boolean;
    checked: boolean;
    onToggle: (on: boolean) => void;
    disabled: boolean;
}) {
    const Icon = config.icon;

    return (
        <Field orientation="horizontal" data-disabled={disabled || undefined}>
            <Checkbox
                checked={checked}
                onCheckedChange={(value) => onToggle(value === true)}
                disabled={disabled}
                aria-label={t("boardMeetings.decision.acceptField", {
                    label: config.label,
                })}
            />
            <FieldContent>
                <FieldLabel>
                    <FieldTitle>
                        <span className="flex items-center gap-1.5">
                            <Icon />
                            {config.label}
                        </span>
                    </FieldTitle>
                </FieldLabel>
                <SummaryValueText value={proposed} isList={config.isList} />
                {hasStored && (
                    <FieldDescription>
                        <span className="font-medium">{t("boardMeetings.decision.currentValue")}</span>
                        <SummaryValueText
                            value={stored}
                            isList={config.isList}
                            muted
                        />
                    </FieldDescription>
                )}
            </FieldContent>
        </Field>
    );
}
