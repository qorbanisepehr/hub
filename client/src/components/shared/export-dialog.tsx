import {
    type ComponentType,
    type ReactNode,
    useEffect,
    useState,
} from "react";
import { toast } from "sonner";
import IconCheckbox from "@tabler/icons-react/icons/IconCheckbox";
import IconDownload from "@tabler/icons-react/icons/IconDownload";
import IconFileText from "@tabler/icons-react/icons/IconFileText";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconSquare from "@tabler/icons-react/icons/IconSquare";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { getApiError } from "@/lib/error-utils";
import { t } from "@/lib/i18n";

export type ExportFormat = "xlsx" | "csv" | "pdf" | "docx";

/** Formats rendered as one printed document (capped rows, forced human form). */
export const DOCUMENT_FORMATS: ExportFormat[] = ["pdf", "docx"];

export function isDocumentFormat(format: string): boolean {
    return (DOCUMENT_FORMATS as string[]).includes(format);
}

export type ExportPresentation = {
    /** Header language: machine keys or Persian labels. */
    headers: "key" | "label";
    /** Date cell calendar: Gregorian, Jalali, or both. */
    calendar: "gregorian" | "persian" | "both";
    /** Digit glyphs for all formatted numbers (dates and numbers alike). */
    digits: "latin" | "persian";
    /** Repeater rows go to their own sheets (xlsx only). */
    detailSheets: boolean;
};

export type ExportFieldOption = {
    key: string;
    label: string;
};

/**
 * Throw from `onExport` to stop the export with your own sentence as the error
 * toast — for validation the shell cannot know about: a scope that still needs
 * a root, a selection that must not be empty. An empty message stops silently,
 * for a caller that has already said its piece (with a richer toast of its own).
 * Any other thrown value keeps the usual treatment: the server's sentence, or
 * the generic failure.
 */
export class ExportRejected extends Error {}

type FormatOption<F extends string> = { value: F; label: string };

type ExportDialogProps<F extends string> = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    /** Field catalog from the backend fields endpoint (columns or sections). */
    fields: ExportFieldOption[];
    fieldsLoading?: boolean;
    /** Legend over the picker — "columns" for tabular exports, "sections" for sheets. */
    fieldsLabel?: string;
    /** Note under the legend, when the domain has something to say about it. */
    fieldsNote?: string;
    /**
     * Formats offered, in display order. Defaults to xlsx + csv. Empty hides
     * the format section entirely, for an export whose format list is itself
     * the picker (the bundle's renderings).
     */
    formats?: FormatOption<F>[];
    /** Note under the format choice, when the format needs one. */
    formatNote?: string;
    /**
     * Controlled format — for a caller whose template library or layout depends
     * on it. When given, the shell displays and reports this value and the
     * caller owns resetting it; when omitted, the shell owns the choice.
     */
    format?: F;
    onFormatChange?: (format: F) => void;
    /** Human-readable summary of the filters the export will honor. */
    activeFilters?: string[];
    /**
     * Show the calendar/digits presentation controls (columns with dates
     * or numbers only — a pure-text export needs no presentation).
     */
    showPresentation?: boolean;
    /**
     * Show the detail-sheets toggle: repeater rows (dependents, education
     * records, …) on their own sheet, addressed by personnel code / national
     * ID, with a count column + hyperlink on the base sheet. xlsx only —
     * other formats silently ignore it.
     */
    showDetailSheets?: boolean;
    /**
     * What an untouched picker means. "none" (default): nothing checked, and
     * an untouched or fully-unchecked picker exports every column — the
     * tabular convention. "all": everything checked in catalog order, where
     * removing the last check means "print none of them" — the sheet
     * convention, and a valid submit. A list: exactly those keys start
     * checked, and arriving at zero picked blocks the submit — a seeded
     * selection that lost everything has nothing left to build.
     */
    initialSelection?: "none" | "all" | string[];
    /**
     * Amber sentence shown when nothing is picked in a non-"none" dialog, so
     * an explicit empty is said out loud instead of looking like "everything".
     */
    emptySelectionWarning?: string;
    /**
     * Domain controls the shell knows nothing about — a scope picker, a
     * template list, an include toggle — rendered between the format choice
     * and the picker. The caller owns the state; `onExport` closes over it.
     */
    extensions?: ReactNode;
    /** Blocks the submit button while the inputs are still arriving. */
    disabled?: boolean;
    /** Runs the export request; throw to surface the error toast. */
    onExport: (options: {
        fields: string[];
        format: F;
        presentation: ExportPresentation;
    }) => Promise<void>;
    /** Optional fill-and-import template download. */
    onTemplate?: (format: F) => Promise<void>;
    /** Toast after a successful export; `null` when the file itself is the feedback. */
    successMessage?: string | null;
    /** Submit button wording, when "download" is the wrong verb (a queued build). */
    submitLabel?: string;
    /** Submit button icon; defaults to the download arrow. */
    submitIcon?: ComponentType<{ className?: string }>;
};

const DEFAULT_FORMATS: FormatOption<string>[] = [
    { value: "xlsx", label: t("export.formatXlsx") },
    { value: "csv", label: t("export.formatCsv") },
];

const DEFAULT_PRESENTATION: ExportPresentation = {
    headers: "label",
    calendar: "persian",
    digits: "latin",
    detailSheets: false,
};

const NO_FILTERS: string[] = [];

/**
 * Shared export dialog: format choice, field picker, the active-filter summary,
 * an extension slot for domain controls, and an optional template download.
 * The caller owns the request itself — the dialog owns the choices and the
 * feedback.
 *
 * THE CHOICES ARE FOR ONE EXPORT. Every open starts from the defaults again —
 * the difference between "print this one differently" and "from now on" — so a
 * reopened dialog never inherits the last answer.
 *
 * THE PICKER SPEAKS IN CATALOG ORDER. The emitted field list is the catalog's
 * order, not the order the boxes were ticked, because the server prints what
 * it is given in the order it is given it, and re-checking a box must not move
 * that section to the end.
 */
export function ExportDialog<F extends string = ExportFormat>({
    open,
    onOpenChange,
    title,
    description,
    fields,
    fieldsLoading = false,
    fieldsLabel = t("export.columns"),
    fieldsNote,
    formats = DEFAULT_FORMATS as FormatOption<F>[],
    formatNote,
    format: formatProp,
    onFormatChange,
    activeFilters = NO_FILTERS,
    showPresentation = false,
    showDetailSheets = false,
    initialSelection = "none",
    emptySelectionWarning,
    extensions,
    disabled = false,
    onExport,
    onTemplate,
    successMessage = t("export.success"),
    submitLabel = t("export.download"),
    submitIcon: SubmitIcon = IconDownload,
}: ExportDialogProps<F>) {
    const [internalFormat, setInternalFormat] = useState<F>(
        formatProp ?? formats[0]?.value ?? ("xlsx" as F),
    );
    const format = formatProp ?? internalFormat;
    const [presentation, setPresentation] = useState<ExportPresentation>(
        DEFAULT_PRESENTATION,
    );
    // null is "untouched": every key in the "all" convention, nothing picked
    // in the "none" one. An array — including an empty one — is an explicit
    // choice, which is what lets "just this once, without that section" and
    // "print none of them" both be sayable.
    const [picked, setPicked] = useState<string[] | null>(
        Array.isArray(initialSelection) ? initialSelection : null,
    );
    const [isExporting, setIsExporting] = useState(false);
    const [isTemplateDownloading, setIsTemplateDownloading] = useState(false);

    // A fresh open starts from the defaults. Done during render (the
    // React-endorsed way to adjust state on a prop change) so the reset uses
    // this render's props without listing them as effect dependencies.
    const [lastOpen, setLastOpen] = useState(open);
    if (open !== lastOpen) {
        setLastOpen(open);
        if (open) {
            setInternalFormat(
                formatProp ?? formats[0]?.value ?? ("xlsx" as F),
            );
            setPresentation(DEFAULT_PRESENTATION);
            setPicked(Array.isArray(initialSelection) ? initialSelection : null);
        }
    }

    const allKeys = fields.map((field) => field.key);
    const chosen =
        picked ?? (initialSelection === "all" ? allKeys : []);

    // A seeded selection that lost every pick has nothing left to build, so
    // the button refuses here rather than the server. The "all" convention
    // stays submittable at zero — an explicit "print none of them" is a real
    // answer there, not a dead one.
    const emptyIsDeadEnd =
        Array.isArray(initialSelection) && chosen.length === 0;

    const isChecked = (key: string) =>
        initialSelection === "all"
            ? picked === null || picked.includes(key)
            : picked !== null && picked.includes(key);

    const allSelected =
        fields.length > 0 && allKeys.every((key) => isChecked(key));

    // PDF/Word route through the kernel's document bridge, which forces the
    // human presentation (label headers, Jalali dates, Persian digits) and
    // ignores detail sheets. Showing the controls would be misleading.
    const isDocument = isDocumentFormat(format);

    const toggleField = (key: string) => {
        setPicked((prev) => {
            const base = prev ?? (initialSelection === "all" ? allKeys : []);
            return base.includes(key)
                ? base.filter((k) => k !== key)
                : [...base, key];
        });
    };

    const toggleAll = () => {
        setPicked(allSelected ? [] : allKeys);
    };

    // Keys the catalog no longer offers are dropped when it (re)arrives, so a
    // remembered selection cannot submit a format or section the server
    // refuses. An untouched picker stays untouched.
    useEffect(() => {
        if (fields.length === 0) return;
        const keys = new Set(fields.map((field) => field.key));
        setPicked((prev) =>
            prev === null || prev.every((key) => keys.has(key))
                ? prev
                : prev.filter((key) => keys.has(key)),
        );
    }, [fields]);

    const handleExport = async () => {
        setIsExporting(true);
        try {
            // Catalog order, not tick order: the server prints what it is
            // given in the order it is given it.
            const ordered = allKeys.filter((key) => chosen.includes(key));
            await onExport({
                fields: ordered,
                format,
                presentation,
            });
            if (successMessage !== null) {
                toast.success(successMessage);
            }
            onOpenChange(false);
        } catch (err) {
            if (err instanceof ExportRejected) {
                if (err.message) toast.error(err.message);
            } else {
                toast.error(getApiError(err) ?? t("export.failed"));
            }
        } finally {
            setIsExporting(false);
        }
    };

    const handleTemplate = async () => {
        if (!onTemplate) return;
        setIsTemplateDownloading(true);
        try {
            await onTemplate(format);
            toast.success(t("export.templateSuccess"));
        } catch (err) {
            if (err instanceof ExportRejected) {
                if (err.message) toast.error(err.message);
            } else {
                toast.error(getApiError(err) ?? t("export.templateFailed"));
            }
        } finally {
            setIsTemplateDownloading(false);
        }
    };

    const chooseFormat = (next: F) => {
        setInternalFormat(next);
        onFormatChange?.(next);
    };

    return (
        <ResponsiveDialog
            open={open}
            onOpenChange={onOpenChange}
            title={title}
            description={description}
            footer={
                <>
                    <Button variant="ghost" onClick={() => onOpenChange(false)}>
                        {t("common.cancel")}
                    </Button>
                    {onTemplate && (
                        <Button
                            variant="outline"
                            onClick={handleTemplate}
                            disabled={
                                isTemplateDownloading || isExporting || isDocument
                            }
                        >
                            {isTemplateDownloading ? (
                                <IconLoader2 className="size-4 animate-spin" />
                            ) : (
                                <IconFileText className="size-4" />
                            )}
                            {t("export.template")}
                        </Button>
                    )}
                    <Button
                        onClick={handleExport}
                        disabled={isExporting || disabled || emptyIsDeadEnd}
                    >
                        {isExporting ? (
                            <IconLoader2 className="size-4 animate-spin" />
                        ) : (
                            <SubmitIcon className="size-4" />
                        )}
                        {submitLabel}
                    </Button>
                </>
            }
        >
            <div className="space-y-6">
                {activeFilters.length > 0 && (
                    <div className="space-y-2">
                        <Label>{t("export.appliedFilters")}</Label>
                        <div className="flex flex-wrap gap-1.5">
                            {activeFilters.map((filter) => (
                                <span
                                    key={filter}
                                    className="bg-muted rounded-md px-2 py-0.5 text-xs text-muted-foreground"
                                >
                                    {filter}
                                </span>
                            ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {t("export.matchingRowsOnly")}
                        </p>
                    </div>
                )}

                {showPresentation && !isDocument && (
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label>{t("export.calendar")}</Label>
                            <RadioGroup
                                value={presentation.calendar}
                                onValueChange={(value) =>
                                    setPresentation((prev) => ({
                                        ...prev,
                                        calendar: value as ExportPresentation["calendar"],
                                    }))
                                }
                                className="flex flex-wrap gap-4"
                            >
                                {(
                                    [
                                        {
                                            value: "persian",
                                            label: t("export.calendarPersian"),
                                        },
                                        {
                                            value: "gregorian",
                                            label: t("export.calendarGregorian"),
                                        },
                                        {
                                            value: "both",
                                            label: t("export.calendarBoth"),
                                        },
                                    ] as const
                                ).map((option) => (
                                    <div
                                        key={option.value}
                                        className="flex items-center gap-2"
                                    >
                                        <RadioGroupItem
                                            value={option.value}
                                            id={`export-calendar-${option.value}`}
                                        />
                                        <Label
                                            htmlFor={`export-calendar-${option.value}`}
                                            className="font-normal cursor-pointer"
                                        >
                                            {option.label}
                                        </Label>
                                    </div>
                                ))}
                            </RadioGroup>
                        </div>

                        {showDetailSheets && (
                            <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        id="export-detail-sheets"
                                        checked={presentation.detailSheets}
                                        onCheckedChange={(checked) =>
                                            setPresentation((prev) => ({
                                                ...prev,
                                                detailSheets:
                                                    checked === true,
                                            }))
                                        }
                                    />
                                    <Label
                                        htmlFor="export-detail-sheets"
                                        className="font-normal cursor-pointer"
                                    >
                                        {t("export.detailSheets")}
                                    </Label>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {t("export.detailSheetsHint")}
                                </p>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label>{t("export.numbers")}</Label>
                            <RadioGroup
                                value={presentation.digits}
                                onValueChange={(value) =>
                                    setPresentation((prev) => ({
                                        ...prev,
                                        digits: value as ExportPresentation["digits"],
                                    }))
                                }
                                className="flex flex-wrap gap-4"
                            >
                                {(
                                    [
                                        {
                                            value: "latin",
                                            label: t("export.digitsLatin"),
                                        },
                                        {
                                            value: "persian",
                                            label: t("export.digitsPersian"),
                                        },
                                    ] as const
                                ).map((option) => (
                                    <div
                                        key={option.value}
                                        className="flex items-center gap-2"
                                    >
                                        <RadioGroupItem
                                            value={option.value}
                                            id={`export-digits-${option.value}`}
                                        />
                                        <Label
                                            htmlFor={`export-digits-${option.value}`}
                                            className="font-normal cursor-pointer"
                                        >
                                            {option.label}
                                        </Label>
                                    </div>
                                ))}
                            </RadioGroup>
                            <p className="text-xs text-muted-foreground">
                                {t("export.persianDigitsWarning")}
                            </p>
                        </div>
                    </div>
                )}

                {formats.length > 0 && (
                    <div className="space-y-2">
                        <Label>{t("export.fileFormat")}</Label>
                        <RadioGroup
                            value={format}
                            onValueChange={(value) => chooseFormat(value as F)}
                            className="flex flex-wrap gap-4"
                        >
                            {formats.map((option) => (
                                <div
                                    key={option.value}
                                    className="flex items-center gap-2"
                                >
                                    <RadioGroupItem
                                        value={option.value}
                                        id={`export-format-${option.value}`}
                                    />
                                    <Label
                                        htmlFor={`export-format-${option.value}`}
                                        className="font-normal cursor-pointer"
                                    >
                                        {option.label}
                                    </Label>
                                </div>
                            ))}
                        </RadioGroup>
                        {isDocument ? (
                            <p className="text-xs text-muted-foreground">
                                {t("export.documentFormatHint")}
                            </p>
                        ) : (
                            formatNote && (
                                <p className="text-xs text-muted-foreground">
                                    {formatNote}
                                </p>
                            )
                        )}
                    </div>
                )}

                {extensions}

                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <Label>{fieldsLabel}</Label>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={toggleAll}
                            disabled={fieldsLoading || fields.length === 0}
                        >
                            {allSelected ? (
                                <IconCheckbox className="size-4" />
                            ) : (
                                <IconSquare className="size-4" />
                            )}
                            {allSelected
                                ? t("export.selectNone")
                                : t("export.selectAll")}
                        </Button>
                    </div>
                    {fieldsNote && (
                        <p className="text-xs text-muted-foreground">
                            {fieldsNote}
                        </p>
                    )}
                    {chosen.length === 0 &&
                        (initialSelection === "none" ? (
                            <p className="text-xs text-muted-foreground">
                                {t("export.noSelectionHint")}
                            </p>
                        ) : (
                            emptySelectionWarning && (
                                <p className="text-xs text-amber-700">
                                    {emptySelectionWarning}
                                </p>
                            )
                        ))}
                    {fieldsLoading ? (
                        <div className="text-muted-foreground flex items-center gap-2 py-4 text-sm">
                            <IconLoader2 className="size-4 animate-spin" />
                            {t("export.loadingFields")}
                        </div>
                    ) : (
                        <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                            {fields.map((field) => (
                                <div
                                    key={field.key}
                                    className="flex items-center gap-2"
                                >
                                    <Checkbox
                                        id={`export-field-${field.key}`}
                                        checked={isChecked(field.key)}
                                        onCheckedChange={() =>
                                            toggleField(field.key)
                                        }
                                    />
                                    <Label
                                        htmlFor={`export-field-${field.key}`}
                                        className="font-normal cursor-pointer"
                                    >
                                        {field.label}
                                    </Label>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </ResponsiveDialog>
    );
}
