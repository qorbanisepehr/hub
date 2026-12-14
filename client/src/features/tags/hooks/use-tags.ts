import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { tagKeys, boardMeetingKeys } from "@/lib/query-keys";
import { getApiError } from "@/lib/error-utils";
import {
    acceptTagMerges,
    attachTags,
    createTag,
    deleteTag,
    fetchTagMergeProposal,
    fetchTagOptions,
    fetchTags,
    proposeTagMerges,
    updateTag,
} from "../api";
import type {
    AcceptTagMergePayload,
    AttachTagsPayload,
    TagListParams,
    TagMergeFocus,
} from "../types";
import { t } from "@/lib/i18n";

/**
 * Server-paginated tag list (tag management UI). The params object is the
 * URL-driven state produced by `useDataTableUrlState`, so the query key
 * changes exactly when the URL does.
 */
export function useTags(params: TagListParams) {
    return useQuery({
        queryKey: tagKeys.list(params as Record<string, unknown>),
        queryFn: async () => {
            const { data } = await fetchTags(params);
            return data;
        },
    });
}

/** Flat option list for pickers / filter bars (tag.view, default cap 100). */
export function useTagOptions(search?: string, perPage?: number) {
    return useQuery({
        queryKey: [...tagKeys.options(), search ?? "", perPage ?? ""] as const,
        queryFn: async () => {
            const { data } = await fetchTagOptions(search, perPage);
            return data.data;
        },
    });
}

export function useCreateTag() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createTag,
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: tagKeys.all });
        },
    });
}

export function useUpdateTag() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            id,
            name,
            slug,
            color,
            description,
        }: {
            id: number;
            name: string;
            slug: string;
            color?: string | null;
            description?: string | null;
        }) => updateTag(id, { name, slug, color, description }),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: tagKeys.all });
            // Meetings embed tag names; a rename must refresh them.
            void queryClient.invalidateQueries({
                queryKey: boardMeetingKeys.all,
            });
        },
    });
}

export function useDeleteTag() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) => deleteTag(id),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: tagKeys.all });
            void queryClient.invalidateQueries({
                queryKey: boardMeetingKeys.all,
            });
        },
    });
}

/** Sync a meeting's tag set; refreshes the meeting detail + lists. */
export function useAttachTags() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: AttachTagsPayload) => attachTags(payload),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: boardMeetingKeys.all,
            });
            // New slugs may have been created on first use.
            void queryClient.invalidateQueries({ queryKey: tagKeys.all });
        },
        onError: (error) => toast.error(getApiError(error)),
    });
}

/**
 * Start a consolidation run, resolving with the run's id.
 *
 * The answer is not here: the model call happens on a worker and the run's
 * `run.progressed` events say when asking again is worth it — a finished run
 * means `fetchTagMergeProposal`, a failed one carries its reason.
 */
export function useProposeTagMerges() {
    return useMutation({
        mutationFn: (focus?: TagMergeFocus) =>
            proposeTagMerges(focus).then((response) => response.data.data.run_id),
        onError: (error) => toast.error(getApiError(error)),
    });
}

/**
 * The proposal for a specific run.
 *
 * The answer is read from the run's cache, never recomputed, so re-asking is
 * cheap and always describes the same run. A run that has not finished yet
 * resolves with `{ state }` instead of a proposal; the caller keeps polling
 * the same run id rather than starting another one.
 */
export function useFetchTagMergeProposal() {
    return useMutation({
        mutationFn: (runId: string) =>
            fetchTagMergeProposal(runId).then((response) => response.data.data),
        onError: (error) => toast.error(getApiError(error)),
    });
}

/**
 * Apply the chosen merge groups.
 *
 * Invalidates board meetings too, not just tags: merging repoints attachments
 * from the duplicate tags onto the canonical one, so every meeting that carried
 * a duplicate now carries a different tag set than the payload the client holds.
 */
export function useAcceptTagMerges() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: AcceptTagMergePayload) =>
            acceptTagMerges(payload).then((response) => response.data),
        onSuccess: (result) => {
            void queryClient.invalidateQueries({ queryKey: tagKeys.all });
            void queryClient.invalidateQueries({
                queryKey: boardMeetingKeys.all,
            });
            toast.success(
                t("tags.mergedToast", {
                    n: result.merged.toLocaleString("fa-IR"),
                }),
            );
        },
        onError: (error) => toast.error(getApiError(error)),
    });
}
