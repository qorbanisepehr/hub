<?php

namespace App\Domains\Tagging\Resources;

use App\Domains\Tagging\Value\ConsolidationFocus;
use App\Domains\Tagging\Value\TagMergeGroup;
use App\Domains\Tagging\Value\TagMergeProposal;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * HTTP contract for a consolidation proposal: the groups, plus which provider
 * and model wrote them.
 *
 * Each tag is rendered through {@see TagResource}, so a tag looks the same here
 * as it does in the tag list — name, slug and usage count — and the Review
 * dialog can show the same badges it shows everywhere else without a second
 * translation.
 *
 * @property TagMergeProposal $resource
 */
class TagMergeProposalResource extends JsonResource
{
    private ?ConsolidationFocus $focus = null;

    private int $stamp = 0;

    /**
     * The question this proposal answers.
     *
     * Not part of the proposal itself — the groups are the answer, and they do
     * not change with what was asked — but the client has to be able to say
     * "this only covers the word «سونگون»" without remembering a request it
     * made two screens ago. So the focus is stamped on at the edge rather than
     * threaded through the value object.
     */
    public function withFocus(ConsolidationFocus $focus): static
    {
        $this->focus = $focus;

        return $this;
    }

    /**
     * The vocabulary token the groups were read against.
     *
     * A proposal read from a run's cache was written against some state of the
     * tags; if a merge or a tag edit has landed since, the groups name slugs
     * that may be gone, and the accept path would silently drop whatever no
     * longer exists. Sending the token lets the Review dialog say "this changed
     * since" and offer a re-run instead of letting a person approve a merge
     * that quietly does less than it says.
     */
    public function withStamp(int $stamp): static
    {
        $this->stamp = $stamp;

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'groups' => array_map(
                fn (TagMergeGroup $group): array => [
                    'canonical' => TagResource::make($group->canonical),
                    'duplicates' => TagResource::collection($group->duplicates),
                    'reason' => $group->reason,
                ],
                $this->resource->groups,
            ),
            'provider' => $this->resource->provider,
            'model' => $this->resource->model,
            'strategy' => $this->focus?->strategy->value,
            'term' => $this->focus?->term,
            'stamp' => $this->stamp,
        ];
    }
}
