import type { AnyFieldApi } from "@tanstack/react-form";

import { t } from "@/lib/i18n";

import { OptionHierarchyField } from "./option-hierarchy-field";

/**
 * Province → city cascader: a thin facade over `OptionHierarchyField` with
 * the place groups, labels and the «prefixed» child value mode (a city's own
 * value is the combined «{province}-{city}» string). See the generic's
 * docblock for the two value models and the two bindings.
 */
export function PlaceCascader({
    provinceField,
    cityField,
    combinedField,
    label,
    provinceLabel = t("forms.province"),
    cityLabel = t("forms.city"),
    placeholder = t("forms.selectProvinceCity"),
    disabled,
    deepSearch = false,
    required,
}: {
    /** Two-field mode: the province form field. */
    provinceField?: AnyFieldApi;
    /** Two-field mode: the city form field. */
    cityField?: AnyFieldApi;
    /** Combined mode: single field storing «{province}-{city}». */
    combinedField?: AnyFieldApi;
    label?: string;
    provinceLabel?: string;
    cityLabel?: string;
    placeholder?: string;
    disabled?: boolean;
    /** Marks the label with the required asterisk and the control with aria-required. */
    required?: boolean;
    /**
     * Opt in to «deep search across every level with path-annotated results».
     * Off by default because it requires loading the full province → city tree
     * up front; the cascader then fetches cities per-province on demand.
     */
    deepSearch?: boolean;
}) {
    return (
        <OptionHierarchyField
            parentGroup="province"
            childGroup="city"
            parentLabel={provinceLabel}
            childLabel={cityLabel}
            parentField={provinceField}
            childField={cityField}
            combinedField={combinedField}
            childValueMode="prefixed"
            label={label}
            placeholder={placeholder}
            disabled={disabled}
            deepSearch={deepSearch}
            required={required}
        />
    );
}
