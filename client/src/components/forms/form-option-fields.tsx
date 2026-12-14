import type { AnyFieldApi } from "@tanstack/react-form";
import { useEffect, useMemo, useState } from "react";

import { PlaceCascader } from "@/components/forms/place-cascader";
import {
    Combobox,
    ComboboxChip,
    ComboboxChipRemove,
    ComboboxChips,
    ComboboxClear,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxInputGroup,
    ComboboxItem,
    ComboboxItemIndicator,
    ComboboxList,
    ComboboxTrigger,
} from "@/components/ui/combobox";
import { Field, FieldError, FieldLabel, RequiredMark } from "@/components/ui/field";
import {
    useFormOptionsByGroup,
    useResolvedFormOptions,
} from "@/features/form-options/hooks/use-form-options";
import type { PublicFormOption } from "@/features/form-options/types";
import { t } from "@/lib/i18n";
import {
    FormCheckboxGroup,
    FormRadioGroup,
    FormSelectField,
} from "./form-fields";

/**
 * Wrappers that bind a form field to a form-options group: they fetch the
 * group's options once (shared React Query cache) and render the matching
 * field primitive, so call sites no longer repeat the
 * `useFormOptionsByGroup(...)` + `.map(...)` boilerplate.
 *
 * The raw `useFormOptionsByGroup` hook remains available for schema gating,
 * summary label maps, and reset effects that need the full option objects.
 */

export type FormOptionFilter = (option: PublicFormOption) => boolean;

type FormOptionFieldProps = {
    field: AnyFieldApi;
    label: string;
    group: string;
    /** Restrict to children of this option value (location groups). */
    parentValue?: string;
    /** Client-side filter applied to the fetched options (e.g. by parent). */
    filter?: FormOptionFilter;
    placeholder?: string;
    disabled?: boolean;
    /** Marks the label with the required asterisk and the control with aria-required. */
    required?: boolean;
};

type SelectOption = { value: string; label: string };

/**
 * Form sections persist the stable value key (slug) instead of the Persian
 * label, so review/summary steps and saved data use consistent identifiers.
 * Field primitives use the value as the stored key and the label for display.
 */
function toSelectOptions(
    options: PublicFormOption[] | undefined,
    filter?: FormOptionFilter,
): SelectOption[] | undefined {
    if (!options) return undefined;
    const source = filter ? options.filter(filter) : options;
    return source.map((option) => ({
        value: option.value,
        label: option.label,
    }));
}

function normalizeStoredValues(stored: unknown): string[] {
    if (typeof stored === "string") return stored ? [stored] : [];
    if (Array.isArray(stored)) {
        return stored.filter(
            (value): value is string =>
                typeof value === "string" && value !== "",
        );
    }
    return [];
}

/**
 * Merge resolved rows for stored-but-missing values into the active option
 * list. A record can hold a value that was deactivated (or whose parent
 * changed) after it was saved; without this merge the UI degrades to showing
 * raw value keys or nothing at all.
 */
function useMergedOptions(
    group: string,
    options: PublicFormOption[] | undefined,
    stored: unknown,
): PublicFormOption[] | undefined {
    const values = normalizeStoredValues(stored);
    const missing =
        options === undefined
            ? []
            : [
                  ...new Set(
                      values.filter(
                          (value) => !options.some((o) => o.value === value),
                      ),
                  ),
              ];

    const { data: resolved } = useResolvedFormOptions(group, missing);

    if (!resolved?.length) return options;

    const extras = resolved.filter(
        (option) => !options?.some((o) => o.value === option.value),
    );

    return extras.length ? [...extras, ...(options ?? [])] : options;
}

export function FormOptionSelectField({
    field,
    label,
    group,
    parentValue,
    filter,
    placeholder,
    disabled,
    required,
}: FormOptionFieldProps) {
    const { data, isLoading } = useFormOptionsByGroup(group, parentValue);
    const merged = useMergedOptions(group, data, field.state.value);
    const options = toSelectOptions(merged, filter);

    return (
        <FormSelectField
            field={field}
            label={label}
            options={options ?? []}
            placeholder={placeholder}
            disabled={disabled}
            loading={isLoading}
            required={required}
        />
    );
}

export function FormOptionRadioGroup({
    field,
    label,
    group,
    parentValue,
    filter,
    required,
}: FormOptionFieldProps) {
    const { data, isLoading } = useFormOptionsByGroup(group, parentValue);
    const merged = useMergedOptions(group, data, field.state.value);
    const options = toSelectOptions(merged, filter);

    return (
        <FormRadioGroup
            field={field}
            label={label}
            options={options ?? []}
            loading={isLoading}
            required={required}
        />
    );
}

export function FormOptionCheckboxGroup({
    field,
    label,
    group,
    parentValue,
    filter,
    required,
}: FormOptionFieldProps) {
    const { data, isLoading } = useFormOptionsByGroup(group, parentValue);
    const merged = useMergedOptions(group, data, field.state.value);
    const options = toSelectOptions(merged, filter);

    return (
        <FormCheckboxGroup
            field={field}
            label={label}
            options={options ?? []}
            loading={isLoading}
            required={required}
        />
    );
}

// ── Searchable Combobox ──

type FormOptionComboboxFieldProps = FormOptionFieldProps & {
    disabled?: boolean;
    /** Cap on items rendered in the popup. Defaults to 50. */
    limit?: number;
    /**
     * Fetch matches from the server per keystroke (debounced `?search=`)
     * instead of fetching the whole group and filtering client-side.
     */
    serverSearch?: boolean;
    /** Debounce delay in ms for server search. Defaults to 300. */
    searchDelay?: number;
    /**
     * Derive the option value to match from the stored form value (used when
     * the stored value is a composite, e.g. the combined «استان-شهر» place).
     * Defaults to the stored value itself.
     */
    deriveDisplayValue?: (stored: unknown) => string;
    /**
     * Transform a chosen option label into the value to store. Defaults to the
     * option label itself. Used by PlaceFields to persist the combined
     * «استان-شهر» string.
     */
    formatValue?: (optionValue: string) => string;
};

function useDebouncedValue(value: string, delay: number): string {
    const [debounced, setDebounced] = useState(value);

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(timer);
    }, [value, delay]);

    return debounced;
}

export function FormOptionComboboxField({
    field,
    label,
    group,
    parentValue,
    filter,
    placeholder = t("common.selectPlaceholder"),
    disabled,
    limit = 50,
    serverSearch = false,
    searchDelay = 300,
    deriveDisplayValue,
    formatValue,
    required,
}: FormOptionComboboxFieldProps) {
    const [query, setQuery] = useState("");
    const debouncedQuery = useDebouncedValue(query, searchDelay);

    const search = serverSearch ? debouncedQuery || undefined : undefined;
    const { data, isLoading } = useFormOptionsByGroup(
        group,
        parentValue,
        search,
    );

    // Keystroke-driven server searches swap the query key per debounce tick;
    // disabling the input then would fight the user. Only the first fetch of
    // the untyped list blocks interaction.
    const isInitialLoading = isLoading && debouncedQuery === "";

    const displayValue = deriveDisplayValue
        ? deriveDisplayValue(field.state.value)
        : (field.state.value as string | undefined);

    const merged = useMergedOptions(group, data, displayValue);

    const items = useMemo(() => {
        const base =
            toSelectOptions(merged, serverSearch ? undefined : filter) ?? [];
        // Values unknown even after resolution (e.g. a deleted option) stay
        // visible as-is so the user can see and clear the stored value.
        if (
            displayValue &&
            !base.some((option) => option.value === displayValue)
        ) {
            base.push({ value: displayValue, label: displayValue });
        }
        return base;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [merged, filter, serverSearch, displayValue]);

    const selectedItem =
        items.find((option) => option.value === displayValue) ?? null;
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

    return (
        <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>
                {label}
                {required && <RequiredMark />}
            </FieldLabel>
            <Combobox
                value={selectedItem}
                onValueChange={(item) =>
                    field.handleChange(
                        formatValue
                            ? formatValue(item?.value ?? "")
                            : (item?.value ?? ""),
                    )
                }
                items={items}
                itemToStringLabel={(item) => item.label}
                filter={serverSearch ? null : undefined}
                limit={limit}
                disabled={disabled || isInitialLoading}
                onInputValueChange={(value, { reason }) => {
                    if (reason === "input-change") {
                        setQuery(value);
                    }
                }}
            >
                <ComboboxInputGroup
                    aria-invalid={isInvalid || undefined}
                    aria-busy={isInitialLoading || undefined}
                >
                    <ComboboxInput
                        id={field.name}
                        placeholder={
                            isInitialLoading
                                ? t("common.loadingEllipsis")
                                : placeholder
                        }
                        aria-invalid={isInvalid || undefined}
                        aria-busy={isInitialLoading || undefined}
                        aria-required={required || undefined}
                        onBlur={field.handleBlur}
                    />
                    {field.state.value ? (
                        <ComboboxClear aria-label={t("common.clear")} />
                    ) : null}
                    <ComboboxTrigger aria-label={t("common.openList")} />
                </ComboboxInputGroup>
                <ComboboxContent>
                    <ComboboxEmpty />
                    <ComboboxList>
                        {(item: SelectOption) => (
                            <ComboboxItem key={item.value} value={item}>
                                <ComboboxItemIndicator />
                                <span className="flex flex-1 shrink-0 gap-2 whitespace-nowrap">
                                    {item.label}
                                </span>
                            </ComboboxItem>
                        )}
                    </ComboboxList>
                </ComboboxContent>
            </Combobox>
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}

/**
 * Multi-select variant of FormOptionComboboxField: stores an array of option
 * value keys on the form field and renders each selection as a removable chip.
 */
export function FormOptionMultiComboboxField({
    field,
    label,
    group,
    filter,
    placeholder = t("common.selectPlaceholder"),
    disabled,
    limit = 50,
    required,
}: FormOptionFieldProps & {
    disabled?: boolean;
    /** Cap on items rendered in the popup. Defaults to 50. */
    limit?: number;
}) {
    const { data, isLoading } = useFormOptionsByGroup(group);
    const selected = normalizeStoredValues(field.state.value);
    const merged = useMergedOptions(group, data, selected);
    const items = useMemo(
        () => toSelectOptions(merged, filter) ?? [],
        [merged, filter],
    );
    const selectedItems = items.filter((item) => selected.includes(item.value));
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

    return (
        <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>
                {label}
                {required && <RequiredMark />}
            </FieldLabel>
            <Combobox
                multiple
                value={selectedItems}
                onValueChange={(nextItems) =>
                    field.handleChange(nextItems.map((item) => item.value))
                }
                items={items}
                itemToStringLabel={(item) => item.label}
                limit={limit}
                disabled={disabled || (isLoading && selected.length === 0)}
            >
                <ComboboxInputGroup
                    aria-invalid={isInvalid || undefined}
                    aria-busy={isLoading || undefined}
                >
                    <ComboboxChips>
                        {selectedItems.map((item) => (
                            <ComboboxChip key={item.value}>
                                {item.label}
                                <ComboboxChipRemove
                                    aria-label={t("common.delete")}
                                />
                            </ComboboxChip>
                        ))}
                        <ComboboxInput
                            id={field.name}
                            placeholder={
                                isLoading && selected.length === 0
                                    ? t("common.loadingEllipsis")
                                    : placeholder
                            }
                            aria-invalid={isInvalid || undefined}
                            aria-required={required || undefined}
                            onBlur={field.handleBlur}
                        />
                    </ComboboxChips>
                    <ComboboxTrigger aria-label={t("common.openList")} />
                </ComboboxInputGroup>
                <ComboboxContent>
                    <ComboboxEmpty />
                    <ComboboxList>
                        {(item: SelectOption) => (
                            <ComboboxItem key={item.value} value={item}>
                                <ComboboxItemIndicator />
                                <span className="flex flex-1 shrink-0 gap-2 whitespace-nowrap">
                                    {item.label}
                                </span>
                            </ComboboxItem>
                        )}
                    </ComboboxList>
                </ComboboxContent>
            </Combobox>
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}

/**
 * Generic location field(s) for a form field that stores a plain-text
 * location value.
 *
 * - `mode: "city"` (default): the PlaceCascader — one searchable two-column
 *   control (province → city). The stored value is the combined place string
 *   «{provinceSlug}-{citySlug}» which matches the city option's own value
 *   column (e.g. «east_azerbaijan-tabriz»). The province is re-derived on
 *   load by splitting on the first `-`.
 * - `mode: "province"`: a single province select bound directly to `field`
 *   (stores the province value key).
 */
export function PlaceFields({
    field,
    mode = "city",
    label = t("forms.placeLabel"),
    provinceLabel = t("forms.province"),
    cityLabel = t("forms.city"),
    placeholder = t("forms.selectProvinceCity"),
    provincePlaceholder = t("forms.selectProvince"),
    required,
}: {
    field: AnyFieldApi;
    mode?: "city" | "province";
    label?: string;
    provinceLabel?: string;
    cityLabel?: string;
    placeholder?: string;
    provincePlaceholder?: string;
    required?: boolean;
}) {
    if (mode === "province") {
        return (
            <FormOptionSelectField
                field={field}
                label={provinceLabel}
                group="province"
                placeholder={provincePlaceholder}
                required={required}
            />
        );
    }

    return (
        <PlaceCascader
            combinedField={field}
            label={label}
            provinceLabel={provinceLabel}
            cityLabel={cityLabel}
            placeholder={placeholder}
            required={required}
        />
    );
}
