import { DEFAULT_FILTER_OPERATOR_LABELS } from "@/components/reui/filters/filters-operators";
import type { FilterLabels } from "@/components/reui/filters/filters-types";
import { t } from "@/lib/i18n";

/** Persian digits for the counts, depths and positions the bar announces. */
const faIR = (count: number) => count.toLocaleString("fa-IR");

/**
 * Persian chrome copy for the reui FilterBar, spread over the shipped English
 * defaults (resolveFilterLabels shallow-merges, so only the overridden keys
 * matter and function-valued labels never fall back half-translated).
 *
 * Every string now lives in the typed dictionary — `dataTable.filterBar.*`
 * for the chrome and `dataTable.filterOperators.*` for the operator wording,
 * with generic vocabulary reusing common.*. What stays in this file is the
 * reui contract itself: the function-valued labels that compose runtime
 * values with dictionary `{param}` patterns, and the separator primitives
 * (« > », «،») that are formatting, not copy.
 */
export const FA_FILTER_LABELS: Partial<FilterLabels> = {
    addFilter: t("dataTable.filterBar.addFilter"),
    advancedFilter: t("dataTable.filterBar.advancedFilter"),
    showRecords: t("dataTable.filterBar.showRecords"),
    builderEmpty: t("dataTable.filterBar.builderEmpty"),
    builderEmptyHint: t("dataTable.filterBar.builderEmptyHint"),
    addCondition: t("dataTable.filterBar.addFilter"),
    addConditionGroup: t("dataTable.filterBar.addConditionGroup"),
    addToGroup: t("dataTable.filterBar.addToGroup"),
    removeGroup: t("dataTable.filterBar.removeGroup"),
    wrapInGroup: t("dataTable.filterBar.wrapInGroup"),
    ungroup: t("dataTable.filterBar.ungroup"),
    moveToTopLevel: t("dataTable.filterBar.moveToTopLevel"),
    moveToGroup: (position) =>
        t("dataTable.filterBar.moveToGroup", { position: faIR(position) }),
    reorder: t("dataTable.filterBar.reorder"),
    reorderHint: t("dataTable.filterBar.reorderHint"),
    groupAll: t("dataTable.filterBar.groupAll"),
    groupAny: t("dataTable.filterBar.groupAny"),
    groupPlaceholder: t("dataTable.filterBar.groupPlaceholder"),
    rowLabel: (condition, depth) =>
        t("dataTable.filterBar.rowLabel", { condition, depth: faIR(depth) }),
    groupLabel: (description, depth) =>
        t("dataTable.filterBar.groupLabel", {
            description,
            depth: faIR(depth),
        }),
    groupAnnouncement: (added) =>
        added
            ? t("dataTable.filterBar.groupAdded")
            : t("dataTable.filterBar.groupRemoved"),
    reorderAnnouncement: (label, position, total) =>
        t("dataTable.filterBar.reorderAnnouncement", {
            label,
            position: faIR(position),
            total: faIR(total),
        }),
    moveAnnouncement: (label, destination, position, total) =>
        t("dataTable.filterBar.moveAnnouncement", {
            label,
            destination,
            position: faIR(position),
            total: faIR(total),
        }),
    clearAll: t("dataTable.filterBar.clearAll"),
    groupMenu: t("dataTable.filterBar.groupMenu"),
    searchFields: t("dataTable.filterBar.searchFields"),
    searchOperators: t("dataTable.filterBar.searchOperators"),
    searchOptions: t("common.searchEllipsis"),
    back: t("common.back"),
    clear: t("common.clear"),
    apply: t("dataTable.filterBar.apply"),
    discard: t("dataTable.filterBar.discard"),
    empty: t("common.noResults"),
    loading: t("common.loadingEllipsis"),
    loadingMore: t("dataTable.filterBar.loadingMore"),
    loadMore: t("dataTable.filterBar.loadMore"),
    error: t("dataTable.filterBar.error"),
    retry: t("common.retry"),
    where: t("dataTable.filterBar.where"),
    and: t("dataTable.filterBar.and"),
    or: t("dataTable.filterBar.or"),
    combinator: t("dataTable.filterBar.combinator"),
    combinatorLabel: (word) =>
        t("dataTable.filterBar.combinatorLabel", { word }),
    duplicate: t("dataTable.filterBar.duplicate"),
    negate: t("dataTable.filterBar.negate"),
    convertToAdvanced: t("dataTable.filterBar.convertToAdvanced"),
    remove: t("common.delete"),
    chipMenu: (fieldLabel) =>
        t("dataTable.filterBar.chipMenu", { fieldLabel }),
    filtersLabel: t("dataTable.filters"),
    filterLabel: (condition) => condition,
    readOnly: t("dataTable.filterBar.readOnly"),
    pathSeparator: " > ",
    valuePlaceholder: t("dataTable.filterBar.valuePlaceholder"),
    selectPlaceholder: t("dataTable.filterBar.selectPlaceholder"),
    noValue: t("dataTable.filterBar.noValue"),
    selectCondition: t("dataTable.filterBar.selectCondition"),
    incomplete: t("dataTable.filterBar.incomplete"),
    branchAffordance: t("dataTable.filterBar.branchAffordance"),
    exclusiveHint: t("dataTable.filterBar.exclusiveHint"),
    exclusiveAnnouncement: (label, cleared) =>
        cleared === 1
            ? t("dataTable.filterBar.exclusiveOne", { label })
            : t("dataTable.filterBar.exclusiveMany", {
                  label,
                  cleared: faIR(cleared),
              }),
    itemCount: (count) =>
        t("dataTable.filterBar.itemCount", { count: faIR(count) }),
    fieldsLabel: t("dataTable.filterBar.fieldsLabel"),
    resultsAnnouncement: (count) =>
        count === 1
            ? t("dataTable.filterBar.resultsOne")
            : t("dataTable.filterBar.resultsMany", { count: faIR(count) }),
    actionsLabel: t("common.actions"),
    stepAnnouncement: (step, label) => {
        if (step === "field") {
            return t("dataTable.filterBar.stepField", { label });
        }
        if (step === "operator") {
            return t("dataTable.filterBar.stepOperator", { label });
        }
        return t("dataTable.filterBar.stepValue", { label });
    },
    countAnnouncement: (count) =>
        count === 1
            ? t("dataTable.filterBar.countOne")
            : t("dataTable.filterBar.countMany", { count: faIR(count) }),
    valueCount: (count) =>
        t("dataTable.filterBar.valueCount", { count: faIR(count) }),
    valueDetail: (summary, values) =>
        t("dataTable.filterBar.valueDetail", {
            summary,
            values: values.join("، "),
        }),
    valueRange: (from, to) => t("dataTable.filterBar.valueRange", { from, to }),
    rangeFrom: (fieldLabel) =>
        t("dataTable.filterBar.rangeFrom", { fieldLabel }),
    rangeTo: (fieldLabel) => t("dataTable.filterBar.rangeTo", { fieldLabel }),
    rangeSeparator: t("dataTable.filterBar.rangeSeparator"),
    negated: (operatorLabel) =>
        t("dataTable.filterBar.negated", { operator: operatorLabel }),
    issueOperator: t("dataTable.filterBar.issueOperator"),
    issueValue: t("dataTable.filterBar.issueValue"),
    issueRange: t("dataTable.filterBar.issueRange"),
    issueRangeOrder: t("dataTable.filterBar.issueRangeOrder"),
    issueEmptyGroup: t("dataTable.filterBar.issueEmptyGroup"),
    issueSummary: (count) =>
        count === 1
            ? t("dataTable.filterBar.issueOne")
            : t("dataTable.filterBar.issueMany", { count: faIR(count) }),
};

/**
 * Persian operator wording for the shipped operator catalog, keyed by the
 * reui pack's snake_case operator ids. The catalog operators our field
 * definitions never offer (the has_* / is_before family) stay on the shipped
 * English defaults — translated copy is moved, never invented.
 */
export const FA_FILTER_OPERATOR_LABELS = {
    ...DEFAULT_FILTER_OPERATOR_LABELS,
    contains: t("dataTable.filterOperators.contains"),
    not_contains: t("dataTable.filterOperators.notContains"),
    starts_with: t("dataTable.filterOperators.startsWith"),
    ends_with: t("dataTable.filterOperators.endsWith"),
    is: t("dataTable.filterOperators.is"),
    is_not: t("dataTable.filterOperators.isNot"),
    empty: t("dataTable.filterOperators.isEmpty"),
    not_empty: t("dataTable.filterOperators.isNotEmpty"),
    eq: t("dataTable.filterOperators.eq"),
    neq: t("dataTable.filterOperators.neq"),
    gt: t("dataTable.filterOperators.gt"),
    gte: t("dataTable.filterOperators.gte"),
    lt: t("dataTable.filterOperators.lt"),
    lte: t("dataTable.filterOperators.lte"),
    between: t("dataTable.filterOperators.between"),
    not_between: t("dataTable.filterOperators.notBetween"),
    is_any_of: t("dataTable.filterOperators.isAnyOf"),
    is_none_of: t("dataTable.filterOperators.isNoneOf"),
} as const;
