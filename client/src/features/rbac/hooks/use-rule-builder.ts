import { useMutation, useQuery } from "@tanstack/react-query";

import { ruleBuilderKeys } from "@/lib/query-keys";
import { fetchRuleBuilderMeta, previewRule } from "@/features/rbac/api";

/**
 * The rule builder's metadata (operators, field types). Cached for five
 * minutes like the other reference datasets.
 */
export function useRuleBuilderMeta() {
    return useQuery({
        queryKey: ruleBuilderKeys.meta(),
        queryFn: async () => {
            const { data } = await fetchRuleBuilderMeta();
            return data.data;
        },
        staleTime: 5 * 60 * 1000,
    });
}

/**
 * Rule preview — a data operation (the dialog renders the result), so no
 * toast: success is the rendered preview, failure is shown inline.
 */
export function usePreviewRule() {
    return useMutation({
        mutationFn: previewRule,
    });
}
