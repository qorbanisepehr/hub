import { api, FORM_DATA_HEADERS } from "@/lib/api";
import type {
    AcceptTagMergePayload,
    AcceptTagMergeResponse,
    AttachTagsPayload,
    AttachTagsResponse,
    MeetingTagSuggestionResult,
    NearTagDto,
    TagDto,
    TagListParams,
    TagListResponse,
    TagMergeFocus,
    TagMergeProposalResponse,
    TagMergeProposalRunDto,
} from "./types";

export function fetchTags(params: TagListParams) {
    return api.get<TagListResponse>("/tags", { params });
}

/** Picker options (unpaginated, capped server-side). */
export function fetchTagOptions(search?: string, perPage?: number) {
    const params: Record<string, string> = {};
    if (search) params.filter = search;
    if (perPage) params.per_page = String(perPage);
    return api.get<{ data: TagDto[] }>("/tags/options", { params });
}

/**
 * The near-miss check behind an inline create field and the editor dialog:
 * which existing tags a name would collide with or sit beside, ranked
 * worst match first. Read-only — the person writing the tag still decides.
 */
export function fetchNearTags(name: string, limit = 5) {
    return api.get<{ data: NearTagDto[] }>("/tags/near", {
        params: { name, limit },
    });
}

export function createTag(payload: {
    name: string;
    slug: string;
    color?: string | null;
    description?: string | null;
}) {
    return api.post<{ data: TagDto }>("/tags", payload);
}

/** Rename / re-slug — both halves are editable on update. Color and
 * description are replace semantics: omitted means cleared. */
export function updateTag(
    id: number,
    payload: {
        name: string;
        slug: string;
        color?: string | null;
        description?: string | null;
    },
) {
    return api.put<{ data: TagDto }>(`/tags/${id}`, payload);
}

export function deleteTag(id: number) {
    return api.delete<{ message: string }>(`/tags/${id}`);
}

/** Full sync semantics: the entity ends up carrying exactly `slugs`. */
export function attachTags(payload: AttachTagsPayload) {
    return api.post<AttachTagsResponse>("/tags/attach", payload);
}

/**
 * Start a consolidation run and get its id back (202).
 *
 * The model call happens on a worker, so this only says the run was accepted.
 * The proposal arrives by asking again for that run — see
 * `fetchTagMergeProposal`.
 */
export function proposeTagMerges(focus?: TagMergeFocus) {
    return api.post<{ data: TagMergeProposalRunDto }>("/tags/consolidate", focus ?? {});
}

/**
 * Read a run's proposal. A cache read on the server, never a second model call.
 *
 * Answers 202 with a `state` while the worker has not finished, so the caller
 * can keep polling the same run instead of starting a new one.
 */
export function fetchTagMergeProposal(runId: string) {
    return api.get<TagMergeProposalResponse>("/tags/consolidate", {
        params: { run_id: runId },
    });
}

/** Apply the chosen groups: attachments move to the canonical tag, duplicates go. */
export function acceptTagMerges(payload: AcceptTagMergePayload) {
    return api.post<AcceptTagMergeResponse>("/tags/consolidate/accept", payload);
}

/**
 * Start a suggestion run for a meeting (202): the model call happens on a
 * worker, so this only says the run was accepted — the answer is read back
 * with `fetchMeetingTagSuggestion` when the run's events say it settled.
 */
export function suggestMeetingTags(meetingId: number | string) {
    return api.post<{ data: { run_id: string } }>("/tags/suggest", {
        taggable_type: "board-meeting",
        taggable_id: meetingId,
    });
}

/** Read a run's suggestion. A cache read on the server, never a second model call. */
export function fetchMeetingTagSuggestion(runId: string) {
    return api.get<{ data: MeetingTagSuggestionResult }>("/tags/suggest", {
        params: { run_id: runId },
    });
}

export function uploadMeetingDocument(meetingId: number | string, formData: FormData) {
    return api.post<{ data: EntityDocumentResponse }>(
        `/board-meetings/${meetingId}/documents`,
        formData,
        { headers: FORM_DATA_HEADERS },
    );
}

interface EntityDocumentResponse {
    id: number;
    usage_id: number;
    uuid: string;
}
