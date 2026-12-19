import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import type { AnyFieldApi } from "@tanstack/react-form";

import {
    NumberField,
    NumberFieldDecrement,
    NumberFieldGroup,
    NumberFieldIncrement,
    NumberFieldInput,
} from "@/components/reui/number-field";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, FieldError, FieldLabel, RequiredMark } from "@/components/ui/field";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
    ColorPicker,
    ColorPickerContent,
    ColorPickerInput,
    type ColorPickerColor,
    nameColorLocalized,
} from "@/components/reui/color-picker";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// ── Text Input ──

/**
 * Persian chrome and color naming for the color picker — every word comes
 * from the dictionary, including the localized namer's vocabulary.
 */
const colorPickerI18n = {
    labels: {
        placeholder: t("colorPicker.placeholder"),
        panelLabel: t("colorPicker.panelLabel"),
        openPicker: t("colorPicker.openPicker"),
        area: t("colorPicker.area"),
        hue: t("colorPicker.hue"),
        saturation: t("colorPicker.saturation"),
        brightness: t("colorPicker.brightness"),
        lightness: t("colorPicker.lightness"),
        chroma: t("colorPicker.chroma"),
        red: t("colorPicker.red"),
        green: t("colorPicker.green"),
        blue: t("colorPicker.blue"),
        alpha: t("colorPicker.alpha"),
        hex: t("colorPicker.hex"),
        format: t("colorPicker.format"),
        eyeDropper: t("colorPicker.eyeDropper"),
        copy: t("colorPicker.copy"),
        copied: t("colorPicker.copied"),
        clear: t("colorPicker.clear"),
        swatches: t("colorPicker.swatches"),
    },
    functions: {
        getColorName: (color: ColorPickerColor) =>
            nameColorLocalized(color, {
                hues: [
                    [15, t("colorPicker.names.pink")],
                    [45, t("colorPicker.names.red")],
                    [80, t("colorPicker.names.orange")],
                    [120, t("colorPicker.names.yellow")],
                    [135, t("colorPicker.names.lime")],
                    [165, t("colorPicker.names.green")],
                    [205, t("colorPicker.names.cyan")],
                    [250, t("colorPicker.names.skyBlue")],
                    [280, t("colorPicker.names.blue")],
                    [300, t("colorPicker.names.violet")],
                    [320, t("colorPicker.names.purple")],
                    [345, t("colorPicker.names.magenta")],
                    [360, t("colorPicker.names.pink")],
                ],
                achromatic: [
                    t("colorPicker.names.black"),
                    t("colorPicker.names.darkGray"),
                    t("colorPicker.names.gray"),
                    t("colorPicker.names.lightGray"),
                    t("colorPicker.names.white"),
                ],
                brown: t("colorPicker.names.brown"),
                olive: t("colorPicker.names.olive"),
                tones: [
                    t("colorPicker.toneGrayish"),
                    t("colorPicker.toneVibrant"),
                ],
                shades: [
                    t("colorPicker.shadeDark"),
                    t("colorPicker.shadeLight"),
                ],
                order: "suffix",
            }),
    },
};

type FormTextFieldProps = {
    field: AnyFieldApi;
    label: string;
    placeholder?: string;
    dir?: "ltr" | "rtl";
    autoComplete?: string;
    hint?: string;
    /** Marks the label with the required asterisk and the input with aria-required. */
    required?: boolean;
};

export function FormTextField({
    field,
    label,
    placeholder,
    dir,
    autoComplete,
    hint,
    required,
}: FormTextFieldProps) {
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

    return (
        <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>
                {label}
                {required && <RequiredMark />}
            </FieldLabel>
            <Input
                id={field.name}
                name={field.name}
                type="text"
                value={field.state.value ?? ""}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder={placeholder}
                dir={dir}
                autoComplete={autoComplete}
                aria-required={required || undefined}
            />
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
            {hint && !isInvalid && (
                <p className="text-xs text-muted-foreground">{hint}</p>
            )}
        </Field>
    );
}

// ── Number Input ──

type FormNumberFieldProps = {
    field: AnyFieldApi;
    label: string;
    placeholder?: string;
    min?: number;
    max?: number;
    required?: boolean;
};

export function FormNumberField({
    field,
    label,
    placeholder,
    min,
    max,
    required,
}: FormNumberFieldProps) {
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

    return (
        <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>
                {label}
                {required && <RequiredMark />}
            </FieldLabel>
            <Input
                id={field.name}
                name={field.name}
                type="number"
                value={field.state.value ?? ""}
                onBlur={field.handleBlur}
                onChange={(e) => {
                    const val = e.target.value;
                    field.handleChange(val === "" ? null : Number(val));
                }}
                placeholder={placeholder}
                min={min}
                max={max}
                dir="ltr"
                aria-required={required || undefined}
            />
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}

// ── Count Input (reui stepper) ──

type FormCountFieldProps = {
    field: AnyFieldApi;
    label: string;
    min?: number;
    max?: number;
    step?: number;
    required?: boolean;
};

export function FormCountField({
    field,
    label,
    min = 0,
    max,
    step = 1,
    required,
}: FormCountFieldProps) {
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

    return (
        <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>
                {label}
                {required && <RequiredMark />}
            </FieldLabel>
            <NumberField
                id={field.name}
                name={field.name}
                value={field.state.value ?? null}
                onValueChange={(value) => field.handleChange(value)}
                min={min}
                max={max}
                step={step}
            >
                <NumberFieldGroup
                    aria-invalid={isInvalid || undefined}
                    aria-required={required || undefined}
                    data-invalid={isInvalid || undefined}
                    className={cn(
                        isInvalid &&
                            "border-destructive ring-3 ring-destructive/20",
                    )}
                >
                    <NumberFieldDecrement />
                    <NumberFieldInput
                        onBlur={field.handleBlur}
                        className="[&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <NumberFieldIncrement />
                </NumberFieldGroup>
            </NumberField>
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}

// ── Date Picker ──

type FormDatePickerProps = {
    field: AnyFieldApi;
    label: string;
    placeholder?: string;
    disabled?: boolean;
    required?: boolean;
};

export function FormDatePicker({
    field,
    label,
    placeholder,
    disabled,
    required,
}: FormDatePickerProps) {
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
    return (
        <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>
                {label}
                {required && <RequiredMark />}
            </FieldLabel>
            <DatePicker
                id={field.name}
                value={field.state.value || null}
                onChange={(val) => field.handleChange(val)}
                placeholder={placeholder}
                disabled={disabled}
                aria-invalid={isInvalid}
                aria-required={required || undefined}
            />
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}

// ── Color Input ──

type FormColorFieldProps = {
    field: AnyFieldApi;
    label: string;
    hint?: string;
};

export function FormColorField({ field, label, hint }: FormColorFieldProps) {
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
    const value = (field.state.value ?? "") as string;

    return (
        <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
            <div className="flex items-center gap-2">
                <ColorPicker
                    value={value}
                    onValueChange={(next) => field.handleChange(next ?? "")}
                    format="hex"
                    i18n={colorPickerI18n}
                >
                    <ColorPickerInput
                        id={field.name}
                        onBlur={field.handleBlur}
                        placeholder="#db7868"
                        dir="ltr"
                        className="font-mono"
                    />
                    <ColorPickerContent />
                </ColorPicker>
            </div>
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}

// ── Textarea ──

type FormTextareaProps = {
    field: AnyFieldApi;
    label: string;
    placeholder?: string;
    rows?: number;
    required?: boolean;
};

export function FormTextarea({
    field,
    label,
    placeholder,
    rows = 3,
    required,
}: FormTextareaProps) {
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

    return (
        <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>
                {label}
                {required && <RequiredMark />}
            </FieldLabel>
            <Textarea
                id={field.name}
                name={field.name}
                value={field.state.value ?? ""}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder={placeholder}
                rows={rows}
                aria-required={required || undefined}
            />
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}

// ── Select ──

type SelectOption = {
    value: string;
    label: string;
};

type FormSelectFieldProps = {
    field: AnyFieldApi;
    label: string;
    options: SelectOption[];
    placeholder?: string;
    disabled?: boolean;
    /** Shows a spinner in the trigger and blocks interaction (option fetch in flight). */
    loading?: boolean;
    required?: boolean;
};

export function FormSelectField({
    field,
    label,
    options,
    placeholder = t("common.selectPlaceholder"),
    disabled,
    loading,
    required,
}: FormSelectFieldProps) {
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

    return (
        <Field data-invalid={isInvalid} data-loading={loading || undefined}>
            <FieldLabel htmlFor={field.name}>
                {label}
                {required && <RequiredMark />}
            </FieldLabel>
            <Select
                value={field.state.value || null}
                onValueChange={(val) => field.handleChange(val ?? "")}
                itemToStringLabel={(val) =>
                    val
                        ? (options.find((o) => o.value === val)?.label ?? val)
                        : ""
                }
                disabled={disabled || loading}
            >
                <SelectTrigger
                    id={field.name}
                    disabled={disabled || loading}
                    aria-required={required || undefined}
                    className="gap-2"
                >
                    {loading ? (
                        <span className="flex items-center gap-2 truncate text-sm text-muted-foreground">
                            <IconLoader2 className="size-4 shrink-0 animate-spin" />
                            {t("common.loadingEllipsis")}
                        </span>
                    ) : (
                        <SelectValue placeholder={placeholder} />
                    )}
                </SelectTrigger>
                <SelectContent>
                    {options.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}

// ── Radio Group ──

type RadioOption = {
    value: string;
    label: string;
};

type FormRadioGroupProps = {
    field: AnyFieldApi;
    label: string;
    options: RadioOption[];
    disabled?: boolean;
    parseValue?: (value: string) => unknown;
    /** Blocks interaction and shows a muted hint (option fetch in flight). */
    loading?: boolean;
    required?: boolean;
};

export function FormRadioGroup({
    field,
    label,
    options,
    disabled,
    parseValue,
    loading,
    required,
}: FormRadioGroupProps) {
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
    const stringValue = String(field.state.value ?? "");

    return (
        <Field data-invalid={isInvalid} data-loading={loading || undefined}>
            <FieldLabel>
                {label}
                {required && <RequiredMark />}
            </FieldLabel>
            {loading ? (
                <p className="text-muted-foreground flex items-center gap-2 py-1 text-sm">
                    <IconLoader2 className="size-4 animate-spin" />
                    {t("common.loadingOptions")}
                </p>
            ) : (
                <RadioGroup
                    value={stringValue}
                    onValueChange={(val) =>
                        field.handleChange(parseValue ? parseValue(val) : val)
                    }
                    disabled={disabled}
                    aria-required={required || undefined}
                    className="flex flex-row flex-wrap gap-4"
                >
                    {options.map((opt) => (
                        <div
                            key={opt.value}
                            className="flex items-center gap-2"
                        >
                            <RadioGroupItem
                                value={opt.value}
                                id={`${field.name}-${opt.value}`}
                            />
                            <label
                                htmlFor={`${field.name}-${opt.value}`}
                                className="text-sm font-normal cursor-pointer"
                            >
                                {opt.label}
                            </label>
                        </div>
                    ))}
                </RadioGroup>
            )}
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}

// ── Checkbox Group ──

type CheckboxOption = {
    value: string;
    label: string;
};

type FormCheckboxGroupProps = {
    field: AnyFieldApi;
    label: string;
    options: CheckboxOption[];
    /** Blocks interaction and shows a muted hint (option fetch in flight). */
    loading?: boolean;
    required?: boolean;
};

export function FormCheckboxGroup({
    field,
    label,
    options,
    loading,
    required,
}: FormCheckboxGroupProps) {
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;
    const selected: string[] = field.state.value ?? [];

    const toggle = (val: string) => {
        const next = selected.includes(val)
            ? selected.filter((v) => v !== val)
            : [...selected, val];
        field.handleChange(next);
    };

    return (
        <Field data-invalid={isInvalid} data-loading={loading || undefined}>
            <FieldLabel>
                {label}
                {required && <RequiredMark />}
            </FieldLabel>
            {loading ? (
                <p className="text-muted-foreground flex items-center gap-2 py-1 text-sm">
                    <IconLoader2 className="size-4 animate-spin" />
                    {t("common.loadingOptions")}
                </p>
            ) : (
                <div className="flex flex-row flex-wrap gap-4">
                    {options.map((opt) => (
                        <div
                            key={opt.value}
                            className="flex items-center gap-2"
                        >
                            <Checkbox
                                id={`${field.name}-${opt.value}`}
                                checked={selected.includes(opt.value)}
                                onCheckedChange={() => toggle(opt.value)}
                            />
                            <label
                                htmlFor={`${field.name}-${opt.value}`}
                                className="text-sm font-normal cursor-pointer"
                            >
                                {opt.label}
                            </label>
                        </div>
                    ))}
                </div>
            )}
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}

// ── Search Select Field ──

type FormSearchSelectFieldProps = {
    field: AnyFieldApi;
    label: string;
    renderSelect: (props: {
        value: number | string | null;
        onChange: (item: never) => void;
    }) => React.ReactNode;
    placeholder?: string;
    required?: boolean;
};

export function FormSearchSelectField({
    field,
    label,
    renderSelect,
    required,
}: FormSearchSelectFieldProps) {
    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

    return (
        <Field data-invalid={isInvalid}>
            <FieldLabel>
                {label}
                {required && <RequiredMark />}
            </FieldLabel>
            {renderSelect({
                value: field.state.value,
                onChange: (item: never) => {
                    const value =
                        item && typeof item === "object" && "id" in item
                            ? (item as { id: number }).id
                            : item;
                    field.handleChange(value);
                },
            })}
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
    );
}
