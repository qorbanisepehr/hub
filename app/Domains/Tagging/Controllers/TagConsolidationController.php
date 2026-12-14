<?php

namespace App\Domains\Tagging\Controllers;

use App\Domains\Tagging\Events\TagMergeAccepted;
use App\Domains\Tagging\Jobs\ProposeTagMergesJob;
use App\Domains\Tagging\Models\Tag;
use App\Domains\Tagging\Requests\AcceptTagMergeRequest;
use App\Domains\Tagging\Requests\ProposeTagMergesRequest;
use App\Domains\Tagging\Resources\TagMergeProposalResource;
use App\Domains\Tagging\Services\TagConsolidator;
use App\Domains\Tagging\Value\TagMergeGroup;
use App\Domains\Tagging\Value\TagMergeProposal;
use App\Support\Realtime\RunState;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

/**
 * The tag consolidator's two halves, both `tag.manage` like the rest of the
 * vocabulary's write surface.
 *
 * `store` asks the model for merge groups. It writes nothing to the vocabulary
 * and holds nothing as a pending merge: the proposal is a view of tags that
 * already exist, so there is no pending row to expire and nothing to clean up
 * when the person closes the tab. What it does hold is the run's *answer*, in
 * the run's cache, keyed by the run id it hands back — because the alternative
 * was re-asking the model on `GET`, and that second ask was the whole problem:
 * a large vocabulary outlived the request timeout and the run looked lost even
 * though the worker had answered.
 *
 * `proposal` is therefore a read of that answer, never a model call. It is the
 * re-read every run event promises, and it is read at the network speed of the
 * server rather than the speed of the model.
 *
 * `accept` is the write. It re-validates every slug against the live vocabulary
 * inside {@see TagConsolidator::merge()}, so a group whose tag was deleted or
 * renamed between propose and accept is dropped rather than crashing — the
 * client holds the proposal, and what it hands back is untrusted like any other
 * request body.
 *
 * The cache is the tag-domain one, not the default `file` store: a proposal
 * has to survive a run boundary (the worker writes it, a later request reads
 * it, possibly on another process), and a store a test can replace — the
 * failure mode this hub already hit once was a run whose answer lived nowhere
 * the reader could reach.
 */
class TagConsolidationController
{
    /** How long a run's answer stays readable, in seconds. */
    public const PROPOSAL_TTL_SECONDS = 3600;

    /**
     * Run keyed by the run's cache. Public and static so the job writes and
     * this controller reads through one spelling.
     */
    public static function cacheKey(string $runId): string
    {
        return 'tag-consolidation:'.$runId;
    }

    public function store(ProposeTagMergesRequest $request): JsonResponse
    {
        $runId = (string) Str::uuid();

        $job = new ProposeTagMergesJob(
            requestedBy: $request->user()?->getKey(),
            runId: $runId,
            focus: $request->focus(),
        );

        $job->reportQueued();

        dispatch($job);

        return response()->json([
            'data' => [
                'run_id' => $runId,
                'strategy' => $request->focus()->strategy->value,
                'term' => $request->focus()->term,
            ],
        ], Response::HTTP_ACCEPTED);
    }

    /**
     * The answer to the run named in the query string.
     *
     * A run that is still going, one that failed, and one never seen all answer
     * the same way — 202 with the state — rather than 404: from the client's
     * point of view "I asked for a run and there is nothing to read yet" is the
     * same situation, and a 404 there would read as a bug.
     */
    public function proposal(ProposeTagMergesRequest $request): JsonResponse
    {
        $runId = $request->runId();

        $entry = $runId === null ? null : Cache::get(self::cacheKey($runId));

        if (! is_array($entry)) {
            return response()->json(['data' => ['state' => RunState::Queued->value]], Response::HTTP_ACCEPTED);
        }

        $state = (string) ($entry['state'] ?? RunState::Queued->value);

        if ($state !== RunState::Finished->value) {
            // The reason and message travel with the state so a client polling
            // instead of listening can settle the same way an event would:
            // "failed" with nothing to say is a spinner with extra steps.
            return response()->json(['data' => [
                'state' => $state,
                'reason' => isset($entry['reason']) ? (string) $entry['reason'] : null,
                'message' => isset($entry['message']) ? (string) $entry['message'] : null,
            ]], Response::HTTP_ACCEPTED);
        }

        $proposal = new TagMergeProposal(
            groups: $this->hydrate((array) ($entry['groups'] ?? [])),
            provider: (string) ($entry['provider'] ?? ''),
            model: isset($entry['model']) ? (string) $entry['model'] : null,
        );

        return (new TagMergeProposalResource($proposal))
            ->withFocus($request->focus())
            ->withStamp(self::stampOf($entry))
            ->response();
    }

    public function accept(AcceptTagMergeRequest $request, TagConsolidator $consolidator): JsonResponse
    {
        $result = $consolidator->merge($request->groups());

        event(new TagMergeAccepted($result->groups, $result->attachmentsMoved));

        return response()->json([
            'merged' => $result->removedCount(),
            'attachments_moved' => $result->attachmentsMoved,
        ]);
    }

    /**
     * The stored slugs as live groups, read against the vocabulary as it is
     * now. A slug that has since been merged away or deleted takes its group
     * with it — the Review dialog never offers a tag the accept path would
     * drop, and the stamp tells the reader the case happened.
     *
     * @param  list<array{canonical: string, duplicates: list<string>, reason?: string}>  $groups
     * @return list<TagMergeGroup>
     */
    private function hydrate(array $groups): array
    {
        $bySlug = Tag::query()
            ->whereIn('slug', collect($groups)->flatMap(
                static fn (array $group): array => [$group['canonical'], ...$group['duplicates']],
            )->all())
            ->get()
            ->keyBy('slug');

        $hydrated = [];

        foreach ($groups as $group) {
            $canonical = $bySlug->get($group['canonical']);
            $duplicates = array_values(array_filter(array_map(
                static fn (string $slug): ?Tag => $bySlug->get($slug),
                $group['duplicates'],
            )));

            if ($canonical === null || $duplicates === []) {
                continue;
            }

            $hydrated[] = new TagMergeGroup($canonical, $duplicates, (string) ($group['reason'] ?? ''));
        }

        return $hydrated;
    }

    private static function stampOf(array $entry): int
    {
        return (int) ($entry['stamp'] ?? 0);
    }
}
