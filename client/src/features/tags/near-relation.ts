import { t } from "@/lib/i18n";

import type { NearTagRelation } from "./types";

/**
 * The Persian sentence a near relation reads as. One place, so the editor
 * dialog and the meeting form's inline create field say the same thing —
 * and so the dictionary's compile-time check holds: `t()` is handed one
 * of three literal paths, never a built string.
 */
export function nearRelationLabel(relation: NearTagRelation): string {
    return t(
        relation === "same"
            ? "tags.near.same"
            : relation === "variant"
              ? "tags.near.variant"
              : "tags.near.similar",
    );
}
