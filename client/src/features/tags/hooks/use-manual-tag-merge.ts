import { useState } from "react";

import type { AcceptTagMergeGroup, TagDto } from "../types";
import { useAcceptTagMerges } from "./use-tags";

/**
 * The manual-merge flow: the person picks which tags fold into which, either
 * from a multi-select on the table (bulk) or from a single tag that should
 * disappear into another (single — offered by the editor when a save collides
 * with an existing name, and from its "merge into" button).
 *
 * The dialog component stays dumb: it receives the mode, the vocabulary and
 * the pre-picked slugs, and reports the groups it built. Everything with a
 * lifecycle — opening, pre-picking, closing, applying — lives here.
 *
 * `onApplied` runs after a successful accept so the caller can react to a
 * vocabulary that just shrank (the section clears the row selection, whose
 * ticks pointed at tags that no longer exist).
 */
export function useManualTagMerge(onApplied?: () => void) {
    const [open, setOpen] = useState(false);
    const [mode, setMode] = useState<"bulk" | "manual" | "single">("manual");

    // Only set in bulk mode: the rows the person ticked. Single mode always
    // reads the whole vocabulary, so the dialog can offer every target.
    const [bulkTags, setBulkTags] = useState<TagDto[] | null>(null);

    // The pre-picked target (canonical) and source (single mode).
    const [canonicalSlug, setCanonicalSlug] = useState<string | null>(null);
    const [singleSourceSlug, setSingleSourceSlug] = useState<string | null>(null);

    const accept = useAcceptTagMerges();

    // Single mode: `sourceSlug` disappears, `targetSlug` is the pre-picked
    // canonical (null = let the person choose).
    const openSingle = (sourceSlug: string, targetSlug: string | null) => {
        setMode("single");
        setBulkTags(null);
        setSingleSourceSlug(sourceSlug);
        setCanonicalSlug(targetSlug);
        setOpen(true);
    };

    // Bulk mode: exactly the ticked rows, pre-picked as both sides.
    const openBulk = (tags: TagDto[]) => {
        setMode("bulk");
        setBulkTags(tags);
        setSingleSourceSlug(null);
        setCanonicalSlug(null);
        setOpen(true);
    };

    const handleOpenChange = (next: boolean) => {
        setOpen(next);
        if (!next) {
            setSingleSourceSlug(null);
            setCanonicalSlug(null);
        }
    };

    const applyGroups = (groups: AcceptTagMergeGroup[]) => {
        accept.mutate({ groups }, {
            onSuccess: () => {
                setOpen(false);
                setCanonicalSlug(null);
                setSingleSourceSlug(null);
                onApplied?.();
            },
        });
    };

    return {
        open,
        mode,
        bulkTags,
        canonicalSlug,
        singleSourceSlug,
        isAccepting: accept.isPending,
        openSingle,
        openBulk,
        handleOpenChange,
        applyGroups,
    };
}
