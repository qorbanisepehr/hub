import type { PaginatedResponse } from "@/lib/types";

/**
 * HTTP contracts for the tagging endpoints (mirror the API resources).
 * Tags are the general tagging service (K3): `slug` is the stable key,
 * `name` the display label, `usage_count` the cross-domain attachment
 * count reported by the list endpoint.
 */

export interface TagDto {
    id: number;
    name: string;
    slug: string;
    /** Presentation layer (F10 / د2-A): null until chosen. */
    color: string | null;
    description: string | null;
    usage_count?: number;
}

export type TagListResponse = PaginatedResponse<TagDto>;

/** One suggested tag: the live pair the run snapped onto the vocabulary. */
export interface SuggestedTag {
    name: string;
    slug: string;
}

/**
 * The suggestion run's answer: the 202 shape while the run has not settled
 * (a state, nothing else), the 200 shape once it has (the tags, and the
 * attribution the hub records beside every model answer).
 */
export type MeetingTagSuggestionResult =
    | {
          state: "queued" | "running" | "failed";
          /** Stable server reason; never rendered. */
          reason?: string | null;
          /** Already-localized sentence for a person. */
          message?: string | null;
      }
    | {
          state: "finished";
          tags: SuggestedTag[];
          provider: string;
          model: string | null;
      };

/** How near an existing tag sits to a name somebody is about to give a tag. */
export type NearTagRelation = "same" | "variant" | "similar";

/** A tag the near-miss check named, and how it relates to the candidate. */
export interface NearTagDto {
    id: number;
    name: string;
    slug: string;
    color: string | null;
    usage_count: number;
    relation: NearTagRelation;
}

/** Standard list params — the shared page/per_page/sort/order/filter contract. */
export interface TagListParams {
    page?: number;
    per_page?: number;
    /** Whitelisted sort columns: `name` | `usage_count`. */
    sort?: string;
    order?: "asc" | "desc";
    filter?: string;
}

export interface AttachTagsPayload {
    taggable_type: string;
    taggable_id: number | string;
    slugs: string[];
}

export interface AttachTagsResponse {
    tags: Array<{ slug: string; name: string }>;
}

/**
 * One candidate merge from the consolidator: the tag a person would keep
 * (`canonical`) and the near-duplicates folded into it, with the model's own
 * one-line justification.
 */
export interface TagMergeGroupDto {
    canonical: TagDto;
    duplicates: TagDto[];
    reason: string;
}

/**
 * How boldly a consolidation run may call two tags one subject. The backend's
 * rules are the source of truth; these are the same three keys.
 */
export type ConsolidationStrategy = "conservative" | "balanced" | "aggressive";

/** What a run was asked to look at — echoed back so the result says what it covers. */
export interface TagMergeFocus {
    strategy: ConsolidationStrategy;
    term: string | null;
}

export interface TagMergeProposalDto {
    groups: TagMergeGroupDto[];
    provider: string;
    model: string | null;
    strategy?: ConsolidationStrategy | null;
    term?: string | null;
    /** Newest tag write the proposal was read against; a mismatch means it is stale. */
    stamp?: number;
}

/** What `POST /tags/consolidate` returns: the run to poll, and what it was asked. */
export interface TagMergeProposalRunDto extends Partial<TagMergeFocus> {
    run_id: string;
}

/**
 * `GET /tags/consolidate?run_id=…` has two shapes: the proposal once the
 * worker finished, or the run's state while it has not (202).
 */
export type TagMergeProposalResponse = {
    data: TagMergeProposalDto | { state: string; reason?: string; message?: string | null };
};

export function isRunState(
    data: TagMergeProposalResponse["data"],
): data is { state: string; reason?: string; message?: string | null } {
    return "state" in data && typeof data.state === "string";
}

/**
 * What the client sends back on accept. Slugs, not full tags, because the
 * server re-reads every tag from the live vocabulary — the client is deciding,
 * not supplying data.
 */
export interface AcceptTagMergeGroup {
    canonical: string;
    duplicates: string[];
}

export interface AcceptTagMergePayload {
    groups: AcceptTagMergeGroup[];
}

export interface AcceptTagMergeResponse {
    merged: number;
    attachments_moved: number;
}
