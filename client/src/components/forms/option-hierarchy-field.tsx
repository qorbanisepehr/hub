import { useMemo } from "react";
import type { AnyFieldApi } from "@tanstack/react-form";
import IconLoader2 from "@tabler/icons-react/icons/IconLoader2";
import IconX from "@tabler/icons-react/icons/IconX";

import { Field, FieldError, FieldLabel, RequiredMark } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import {
    Cascader,
    CascaderBreadcrumb,
    CascaderContent,
    CascaderEmpty,
    CascaderInput,
    CascaderItems,
    CascaderList,
    CascaderNav,
    CascaderPanel,
    CascaderStatus,
    CascaderTrigger,
    CascaderValue,
    type CascaderLabels,
    type CascaderNode,
} from "@/components/reui/cascader";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { fetchFormOptionsByGroup } from "@/features/form-options/api";
import {
    useFormOptionsByGroup,
    useResolvedFormOptions,
} from "@/features/form-options/hooks/use-form-options";

/** Qualifies a plain child value in the tree: «{parentValue}::{childValue}». */
const HIERARCHY_SEPARATOR = "::";

/**
 * How the CHILD field stores its value:
 *
 * - `"prefixed"` (places): the child option's own value is globally unique and
 *   already embeds its parent («{province}-{city}»). The tree uses it
 *   as-is, one field can hold the whole thing (`combinedField`), and the
 *   parent is re-derived by splitting the stored value.
 * - `"plain"` (e.g. دین/مذهب): the child option stores its own bare value,
 *   which may collide with a parent option's value (مذهب `jewish` == دین
 *   `jewish`). Child nodes are therefore qualified in the tree as
 *   «{parentValue}::{childValue}» and the parent lives in its own field.
 */
export type HierarchyChildValueMode = "plain" | "prefixed";

type OptionHierarchyFieldProps = {
    parentGroup: string;
    childGroup: string;
    parentLabel: string;
    childLabel: string;
    /** Two-field mode: the field bound to the parent option's value. */
    parentField?: AnyFieldApi;
    /** Two-field mode: the field bound to the child option's value. */
    childField?: AnyFieldApi;
    /**
     * `childValueMode: "prefixed"` only: ONE field storing the whole child
     * option value (the combined place string). Pass INSTEAD of the two
     * separate fields.
     */
    combinedField?: AnyFieldApi;
    childValueMode: HierarchyChildValueMode;
    label?: string;
    placeholder?: string;
    disabled?: boolean;
    /** Marks the label with the required asterisk and the trigger with aria-required. */
    required?: boolean;
    /**
     * Opt in to «deep search across every level with path-annotated results».
     * Off by default: children load per-parent on demand instead of loading
     * the full hierarchy up front.
     */
    deepSearch?: boolean;
};

/**
 * A parent → child option hierarchy rendered as ONE cascader control, e.g.
 * استان → شهر (places) or دین → مذهب (ordinary groups wired by
 * `parent_value`). `PlaceCascader` is a thin facade over this component.
 *
 * The two value models live in `childValueMode` — see its docblock. Both keep
 * the tree index collision-free: reui dedupes nodes by value, and «plain»
 * child values can equal a parent's.
 */export function OptionHierarchyField({
    parentGroup,
    childGroup,
    parentLabel,
    childLabel,
    parentField,
    childField,
    combinedField,
    childValueMode,
    label,
    placeholder,
    disabled,
    deepSearch = false,
    required,
}: OptionHierarchyFieldProps) {
    const combined = combinedField !== undefined;
    if (
        process.env.NODE_ENV !== "production" &&
        (!childField !== !parentField ||
            (combined && (parentField || childField)))
    ) {
        throw new Error(
            "OptionHierarchyField requires either combinedField, or both parentField and childField.",
        );
    }
    // Non-null in two-field mode; guarded by the arity check above.
    const parent = parentField!;
    const child = childField!;
    const plain = childValueMode === "plain";

    // ── Current field values ────────────────────────────────────────────────
    // Combined mode derives the parent by splitting the stored child value.
    const childValue = (
        (combined
            ? combinedField!.state.value
            : child.state.value) as string | undefined
    ) ?? "";
    const parentValue = combined
        ? (plain ? "" : childValue.split("-")[0] ?? "")
        : ((parent.state.value as string | undefined) ?? "");

    const { data: parentOptions, isPending: parentPending } =
        useFormOptionsByGroup(parentGroup);
    // The full child group — only fetched when `deepSearch` is on. Children
    // otherwise load per-parent on demand; «deep» search only sees nodes the
    // index has loaded, so it needs the full hierarchy up front.
    const { data: childOptions } = useFormOptionsByGroup(
        childGroup,
        undefined,
        undefined,
        deepSearch,
    );
    // Resolve the saved child's real label for the trigger display, including
    // inactive options. Disabled until a stored value exists.
    const resolvedQuery = useResolvedFormOptions(
        childGroup,
        childValue ? [childValue] : [],
    );
    const resolvedChild = resolvedQuery.data?.[0] ?? null;

    // The cascader's committed value. Prefixed mode: the child's own value.
    // Plain mode: the collision-free «parent::child» composite — «""» while
    // nothing is committed, since reui treats an empty string as unselected.
    const treeValue = plain
        ? childValue
            ? `${parentValue}${HIERARCHY_SEPARATOR}${childValue}`
            : ""
        : childValue;

    const isInvalid =
        (!combined && parent.state.meta.isTouched && !parent.state.meta.isValid) ||
        ((combined ? combinedField!.state.meta : child.state.meta).isTouched &&
            !(combined ? combinedField!.state.meta : child.state.meta).isValid);

    // ── Tree construction ───────────────────────────────────────────────────
    const items = useMemo<CascaderNode[]>(() => {
        const parents = (parentOptions ?? []).map((option) => ({
            value: option.value,
            label: option.label,
            keywords: option.en_name ? [option.en_name] : undefined,
            hasChildren: true,
        }));
        if (!deepSearch) return parents;

        const childrenOf = new Map<string, CascaderNode[]>();
        for (const option of childOptions ?? []) {
            const bucketKey = option.parent_value ?? "";
            const node: CascaderNode = plain
                ? {
                      value: `${bucketKey}${HIERARCHY_SEPARATOR}${option.value}`,
                      label: option.label,
                      keywords: option.en_name ? [option.en_name] : undefined,
                  }
                : {
                      value: option.value,
                      label: option.label,
                      keywords: option.en_name ? [option.en_name] : undefined,
                  };
            const bucket = childrenOf.get(bucketKey);
            if (bucket) bucket.push(node);
            else childrenOf.set(bucketKey, [node]);
        }
        return parents.map((parentNode) => ({
            value: parentNode.value,
            label: parentNode.label,
            hasChildren: parentNode.hasChildren,
            children: childrenOf.get(parentNode.value) ?? [],
        }));
    }, [parentOptions, childOptions, deepSearch, plain]);

    // The stored child → its tree node value.
    const childNodeValue = (ownValue: string, parentNodeValue: string) =>
        plain
            ? `${parentNodeValue}${HIERARCHY_SEPARATOR}${ownValue}`
            : ownValue;

    const handleValueChange = (value: string) => {
        if (plain) {
            const separator = value.indexOf(HIERARCHY_SEPARATOR);
            // A bare parent value never commits with `selectable="leaf"`
            // (parent rows navigate); ignore it as a defensive no-op.
            if (separator === -1) return;
            const nextParent = value.slice(0, separator);
            const nextChild = value.slice(HIERARCHY_SEPARATOR.length + separator);
            if (nextParent === parentValue && nextChild === childValue) return;
            parent.handleChange(nextParent);
            child.handleChange(nextChild);
            return;
        }
        if (value === childValue) return;
        if (combined) {
            // The child option's own value IS the combined place string.
            combinedField!.handleChange(value);
        } else {
            parent.handleChange(value.split("-")[0] ?? "");
            child.handleChange(value);
        }
    };

    // Rebuild the parent → child ancestor chain for a saved selection so the
    // trigger can label a value whose children haven't been fetched yet.
    const resolveValue = async (value: string) => {
        const committed = value || treeValue;
        if (!committed) return [];
        let ownParent = "";
        let ownChild = committed;
        if (plain) {
            const separator = committed.indexOf(HIERARCHY_SEPARATOR);
            // A bare parent value is not a committed selection (the child is
            // what commits); nothing to resolve.
            if (separator === -1) return [];
            ownParent = committed.slice(0, separator);
            ownChild = committed.slice(HIERARCHY_SEPARATOR.length + separator);
        } else {
            ownParent = committed.split("-")[0] ?? "";
        }
        const parentNode = (parentOptions ?? []).find(
            (option) => option.value === ownParent,
        );
        const childNode: CascaderNode = {
            value: childNodeValue(ownChild, ownParent),
            label: resolvedChild?.label ?? ownChild,
        };
        if (!parentNode) return [childNode];
        return [
            { value: parentNode.value, label: parentNode.label },
            childNode,
        ];
    };

    // Touch every bound field on blur; the required field (parent in plain
    // mode, child otherwise) is the one whose errors surface first.
    const onBlur = () => {
        parent?.handleBlur();
        child?.handleBlur();
        combinedField?.handleBlur();
    };

    // Called by the trigger's trailing clear button. Bypasses
    // `handleValueChange("")`: it rightly refuses a bare parent value in plain
    // mode, but an intentional clear IS a bare-parent commit (both fields).
    const handleClear = () => {
        if (combined) {
            combinedField!.handleChange("");
        } else {
            parent.handleChange("");
            child.handleChange("");
        }
    };

    const errorSource: AnyFieldApi | undefined = !combined
        ? parent.state.meta.isTouched && !parent.state.meta.isValid
            ? parent
            : child
        : combinedField;

    const unstyled =
        (!!parentValue && parentPending) ||
        (!!childValue && childPending(resolvedQuery.isPending, resolvedChild));

    const cascaderLabels = useMemo(
        () => buildHierarchyLabels(parentLabel, childLabel, label),
        [parentLabel, childLabel, label],
    );

    return (
        <Field data-invalid={isInvalid}>
            {label && (
                <FieldLabel>
                    {label}
                    {required && <RequiredMark />}
                </FieldLabel>
            )}
            <div className="relative">
                <Cascader
                    items={items}
                    // ALWAYS a string: reui treats "" as nothing selected, and
                    // passing `undefined` until the first commit would flip the
                    // cascader from uncontrolled to controlled mid-life, stranding
                    // its state (every later commit then looks like a no-op).
                    value={treeValue}
                    onValueChange={handleValueChange}
                    resolveValue={resolveValue}
                    searchScope={deepSearch ? "deep" : "level"}
                    getChildren={
                        deepSearch
                            ? undefined
                            : hierarchyLazyChildren(childGroup, plain)
                    }
                    labels={cascaderLabels}
                    disabled={disabled}
                >
                    <CascaderTrigger
                        // The trailing clear button stands in for the chevron
                        // while there is something to clear (reui's documented
                        // pattern; a clear INSIDE the trigger would nest a
                        // button in a button).
                        showIcon={!treeValue}
                        render={
                            <Button
                                variant="outline"
                                aria-label={placeholder ?? label ?? ""}
                                aria-required={required || undefined}
                                data-invalid={isInvalid || undefined}
                                className={cn(
                                    "h-8 w-full justify-between font-normal",
                                    isInvalid &&
                                        "border-destructive ring-3 ring-destructive/20",
                                    !treeValue && "text-muted-foreground",
                                    // Reserve the chevron's width while the
                                    // clear button replaces it, so a long
                                    // summary truncates before the button.
                                    treeValue && "pe-7",
                                )}
                            />
                        }
                        onBlur={onBlur}
                    >
                        <CascaderValue
                            placeholder={
                                placeholder ??
                                t("forms.selectHierarchy", {
                                    parent: parentLabel,
                                    child: childLabel,
                                })
                            }
                        >
                            {() => {
                                if (!treeValue) {
                                    return (
                                        <span className="text-muted-foreground truncate">
                                            {placeholder ??
                                                t("forms.selectHierarchy", {
                                                    parent: parentLabel,
                                                    child: childLabel,
                                                })}
                                        </span>
                                    );
                                }
                                if (unstyled) {
                                    return (
                                        <span className="flex items-center gap-2 text-muted-foreground truncate">
                                            <IconLoader2 className="size-3.5 animate-spin" />
                                            <span>{t("common.loadingEllipsis")}</span>
                                        </span>
                                    );
                                }
                                if (!childValue) {
                                    return (
                                        <span className="truncate">
                                            {parentLabelOf(parentOptions, parentValue)}
                                        </span>
                                    );
                                }
                                return (
                                    <span className="truncate">
                                        <span className="text-muted-foreground">
                                            {parentLabelOf(parentOptions, parentValue)}
                                        </span>
                                        <span className="mx-1">—</span>
                                        <span>{resolvedChild?.label ?? childValue}</span>
                                    </span>
                                );
                            }}
                        </CascaderValue>
                    </CascaderTrigger>

                    <CascaderContent className="w-72">
                        <CascaderPanel>
                            <CascaderNav>
                                <CascaderInput placeholder={t("common.searchEllipsis")} />
                            </CascaderNav>
                            <CascaderBreadcrumb />
                            <CascaderEmpty />
                            <CascaderList>
                                <CascaderItems />
                            </CascaderList>
                            <CascaderStatus />
                        </CascaderPanel>
                    </CascaderContent>
                </Cascader>
                {treeValue && !disabled ? (
                    <button
                        type="button"
                        aria-label={t("common.clear")}
                        onClick={handleClear}
                        className="absolute end-2 top-1/2 -translate-y-1/2 flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors outline-none select-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                        <IconX className="size-4" aria-hidden="true" />
                    </button>
                ) : null}
            </div>
            {isInvalid && <FieldError errors={errorSource?.state.meta.errors} />}
        </Field>
    );
}

/**
 * Default (cheap) mode: fetch one parent's children on demand. Plain mode
 * qualifies child node values so they cannot collide with parent values.
 */
function hierarchyLazyChildren(
    childGroup: string,
    plain: boolean,
): (node: CascaderNode | null) => Promise<CascaderNode[]> {
    return async (node) => {
        const parentValue = node?.value;
        if (!parentValue) return [];
        const { data } = await fetchFormOptionsByGroup(childGroup, parentValue);
        return (data.data ?? []).map((option) => ({
            value: plain
                ? `${parentValue}${HIERARCHY_SEPARATOR}${option.value}`
                : option.value,
            label: option.label,
            keywords: option.en_name ? [option.en_name] : undefined,
        }));
    };
}

function childPending(isPending: boolean, resolvedChild: unknown): boolean {
    // The resolve query reports pending only while it has no data; a genuinely
    // unknown stored value resolves to an empty set and settles for good.
    return isPending && resolvedChild === null;
}

function parentLabelOf(
    parentOptions: { value: string; label: string }[] | undefined,
    parentValue: string,
): string {
    return (
        parentOptions?.find((option) => option.value === parentValue)?.label ??
        parentValue
    );
}

/** Persian digits for spoken and visible counts. */
const faIR = (count: number) => count.toLocaleString("fa-IR");

/**
 * Composes the cascader's label contract from the dictionary: every word is
 * a `forms.optionHierarchy.*` leaf, `{param}` templates resolve through
 * `t()`, and only the number formatting and the dynamic values stay here.
 */
function buildHierarchyLabels(
    parentLabel: string,
    childLabel: string,
    panelLabel?: string,
): CascaderLabels {
    return {
        search: (parent) =>
            t("forms.optionHierarchy.searchIn", {
                parent: parent ?? parentLabel,
            }),
        back: t("forms.optionHierarchy.back"),
        loading: t("forms.optionHierarchy.loading"),
        loadingMore: t("forms.optionHierarchy.loadingMore"),
        loadMore: t("forms.optionHierarchy.loadMore"),
        error: t("forms.optionHierarchy.error"),
        retry: t("forms.optionHierarchy.retry"),
        empty: t("forms.optionHierarchy.empty"),
        selectedCount: (count) =>
            t("forms.optionHierarchy.selectedCount", { count: faIR(count) }),
        breadcrumbLabel: t("forms.optionHierarchy.breadcrumbLabel"),
        chipsLabel: t("forms.optionHierarchy.chipsLabel"),
        removeChip: (label) =>
            t("forms.optionHierarchy.removeChip", { label }),
        pathSeparator: " / ",
        rootLevel: parentLabel,
        itemCount: (count) =>
            t("forms.optionHierarchy.itemCount", { count: faIR(count) }),
        branchAffordance: t("forms.optionHierarchy.branchAffordance"),
        selectedState: t("forms.optionHierarchy.selectedState"),
        partiallySelectedState: t("forms.optionHierarchy.partiallySelectedState"),
        columnsLabel: t("forms.optionHierarchy.columnsLabel"),
        actionsLabel: t("forms.optionHierarchy.actionsLabel"),
        submenuAffordance: t("forms.optionHierarchy.submenuAffordance"),
        panelLabel:
            panelLabel ??
            t("forms.selectHierarchy", { parent: parentLabel, child: childLabel }),
        keyboardHint: () => "",
        rootAnnouncement: (count) =>
            t("forms.optionHierarchy.parentWithCount", {
                parent: parentLabel,
                count: faIR(count),
            }),
        expandedAnnouncement: (value, count) =>
            t("forms.optionHierarchy.expandedAnnouncement", {
                value,
                count: faIR(count),
            }),
        collapsedAnnouncement: (value) =>
            t("forms.optionHierarchy.collapsedAnnouncement", { value }),
        levelAnnouncement: (parent, _depth, count) =>
            t("forms.optionHierarchy.parentWithCount", {
                parent,
                count: faIR(count),
            }),
        resultsAnnouncement: (count) =>
            t("forms.optionHierarchy.resultsAnnouncement", { count: faIR(count) }),
        maxReachedAnnouncement: (max) =>
            t("forms.optionHierarchy.maxReachedAnnouncement", {
                max: faIR(max),
            }),
        cascadeAnnouncement: (value, count, selecting) =>
            selecting
                ? t("forms.optionHierarchy.cascadeSelectedAnnouncement", {
                      value,
                      count: faIR(count),
                  })
                : t("forms.optionHierarchy.cascadeDeselectedAnnouncement", {
                      value,
                      count: faIR(count),
                  }),
        searchingAnnouncement: t("forms.optionHierarchy.searchingAnnouncement"),
    };
}
