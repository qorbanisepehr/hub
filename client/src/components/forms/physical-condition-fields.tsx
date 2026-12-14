import { useEffect } from "react";
import { useStore } from "@tanstack/react-form";

import { FormOptionSelectField } from "./form-option-fields";
import { useFormOptionsByGroup } from "@/features/form-options/hooks/use-form-options";
import { optionEnumOptional } from "@/features/form-options/schema";
import {
    DISABLED_PHYSICAL_CONDITIONS,
} from "@/components/person-forms/constants";
import { getFormValuePath } from "@/lib/form-utils";
import { t } from "@/lib/i18n";
import { zodFieldValidators } from "@/lib/validation-helpers";
import type { SectionFormApi } from "@/types/form-types";

export type PhysicalConditionFieldsForm = SectionFormApi;

type PhysicalConditionFieldsProps = {
    form: PhysicalConditionFieldsForm;
    conditionField: string;
    typeField: string;
    conditionLabel?: string;
    typeLabel?: string;
};

/**
 * Physical-condition select bound to the `physical_condition` form-options
 * group, revealing a `disability_type` select only when the chosen condition
 * counts as a disability. Clearing the condition also clears the type so
 * stale values never leak into the payload.
 */
export function PhysicalConditionFields({
    form,
    conditionField,
    typeField,
    conditionLabel = t("forms.physicalCondition"),
    typeLabel = t("forms.disabilityType"),
}: PhysicalConditionFieldsProps) {
    const condition = useStore(form.store, (s) =>
        getFormValuePath(s.values, conditionField) as string | undefined,
    );

    const showDisability =
        condition !== undefined && DISABLED_PHYSICAL_CONDITIONS.has(condition);

    useEffect(() => {
        if (!showDisability) {
            const current = form.state.values;
            const pathParts = typeField.split(".");
            let currentValue: unknown = current as Record<string, unknown>;
            for (const key of pathParts) {
                if (currentValue == null) break;
                currentValue = (currentValue as Record<string, unknown>)[key] as string | undefined;
            }
            if (currentValue !== "" && currentValue !== undefined) {
                form.setFieldValue(typeField, "", { dontUpdateMeta: true });
            }
        }
    }, [showDisability, form, typeField]);

    const { data: conditionOptions } = useFormOptionsByGroup("physical_condition");
    const { data: typeOptions } = useFormOptionsByGroup("disability_type");

    const optionsLoaded =
        conditionOptions !== undefined && typeOptions !== undefined;

    const conditionSchema = optionEnumOptional(
        conditionOptions ?? [],
        t("forms.invalidPhysicalCondition"),
    );
    const typeSchema = optionEnumOptional(
        typeOptions ?? [],
        t("forms.invalidDisabilityType"),
    );

    return (
        <>
            <form.Field
                name={conditionField}
                validators={
                    optionsLoaded
                        ? zodFieldValidators(conditionSchema)
                        : undefined
                }
            >
                {(field) => (
                    <FormOptionSelectField
                        field={field}
                        label={conditionLabel}
                        group="physical_condition"
                    />
                )}
            </form.Field>

            {showDisability && (
                <form.Field
                    name={typeField}
                    validators={
                        optionsLoaded ? zodFieldValidators(typeSchema) : undefined
                    }
                >
                    {(field) => (
                        <FormOptionSelectField
                            field={field}
                            label={typeLabel}
                            group="disability_type"
                        />
                    )}
                </form.Field>
            )}
        </>
    );
}
