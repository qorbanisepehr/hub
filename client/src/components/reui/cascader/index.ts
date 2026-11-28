/**
 * Vendored from ReUI (reui.io) — copied into this tree, never installed
 * from npm. It will never update itself: upstream fixes are hand-ported,
 * and each port gets a note appended to this block.
 *
 * In-tree since: b4c8117c (2026-09-22; pre-squash vendor 368fbbf4, 2026-09-12).
 * Upstream version at copy time: not recorded — treat as an untagged
 * snapshot and diff against a fresh ReUI export before porting.
 * Known local touches: none recorded on this path; never exhaustively
 * diffed against upstream.
 * Fate: kept (review decision D8, option A); its sole consumer is the place hierarchy field (option-hierarchy-field/place-cascader) — swapping it for a lightweight picker is option B, deferred to a later phase.
 */

export {
    Cascader,
    CascaderContent,
    CascaderEmpty,
    CascaderList,
    CascaderPanel,
    CascaderStatus,
    CascaderTrigger,
    useCascader,
    useCascaderActions,
    useCascaderHighlight,
    useCascaderRender,
    useCascaderSelection,
    useCascaderState,
} from "./cascader";
export type {
    CascaderBaseProps,
    CascaderProps,
    CascaderSingleProps,
    CascaderMultipleProps,
    CascaderContextValue,
    CascaderSelection,
    CascaderPathChangeReason,
} from "./cascader";
export { CascaderBack, CascaderBreadcrumb, CascaderInput, CascaderNav, CascaderValue } from "./cascader-nav";
export type { CascaderBackProps, CascaderBreadcrumbProps, CascaderInputProps, CascaderNavProps, CascaderValueProps } from "./cascader-nav";
export { CascaderGroup, CascaderItem, CascaderItems, CascaderLabel, CascaderSeparator } from "./cascader-item";
export type { CascaderItemProps, CascaderItemsProps, CascaderGroupProps, CascaderLabelProps, CascaderSeparatorProps, CascaderRowEvent } from "./cascader-item";
export { CascaderColumns, CascaderColumnPanel } from "./cascader-columns";
export type { CascaderColumnsProps, CascaderColumnPanelProps } from "./cascader-columns";
export * from "./cascader-types";
export { CASCADER_LABELS, resolveCascaderLabels } from "./cascader-i18n";
export type { CascaderGetChildren, CascaderOnSearch, CascaderResolveValue } from "./cascader-async";
export { useCascaderAnchor } from "./cascader";
export type { CascaderContentProps } from "./cascader";
export type { CascaderListProps } from "./cascader";
