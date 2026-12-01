import { useQuery } from "@tanstack/react-query";

import { tagKeys } from "@/lib/query-keys";
import { fetchNearTags } from "../api";

/**
 * The existing tags a candidate name would twin with, following typing.
 *
 * The caller hands over a debounced value — a keystroke is not a question
 * yet — and only names long enough to mean something are asked about.
 * Short-lived on purpose: the vocabulary moves (a merge, an inline create),
 * and a stale "same" after one of those would silence the one honest hint
 * this exists to give.
 */
export function useNearTags(name: string) {
    return useQuery({
        queryKey: tagKeys.near(name),
        queryFn: async () => {
            const { data } = await fetchNearTags(name);
            return data.data;
        },
        staleTime: 15_000,
        enabled: name.trim().length >= 2,
    });
}
