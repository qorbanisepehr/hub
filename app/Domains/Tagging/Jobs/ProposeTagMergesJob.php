<?php

namespace App\Domains\Tagging\Jobs;

use App\Domains\Ai\Exceptions\AiNotConfigured;
use App\Domains\Tagging\Controllers\TagConsolidationController;
use App\Domains\Tagging\Services\TagConsolidator;
use App\Domains\Tagging\Value\ConsolidationFocus;
use App\Support\Realtime\Concerns\ReportsRunProgress;
use App\Support\Realtime\RunState;
use App\Support\Realtime\Value\RunSubject;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Cache;
use Throwable;

/**
 * Ask the model for merge groups, on a worker.
 *
 * Running the model call inside the request meant the «ادغام هوشمند» button
 * held a spinner for as long as a cold model took to read the vocabulary. The
 * proposal is still not a stored *resource* — it is a view of the vocabulary,
 * and the client is the one that holds it and sends the chosen groups back to
 * `accept`, where they are re-validated against the live tags. What is kept is
 * the run's answer, in the run's cache, so the re-read after the event does not
 * ask the model again.
 *
 * Uniqueness is per person: two administrators asking independently should each
 * get their own proposal, because the answer is about a vocabulary that may
 * have moved between the two presses. The same person pressing twice, before
 * the first answers, is a duplicate.
 */
class ProposeTagMergesJob implements ShouldBeUnique, ShouldQueue
{
    use Queueable;
    use ReportsRunProgress;

    /**
     * Room for every segment in the plan. A registry that needs N calls needs
     * N times the per-call ceiling; the segment budget is sized so N is small
     * on any registry a person would review, and this is what keeps a long one
     * from being killed mid-plan.
     */
    public int $timeout = 1200;

    public int $tries = 1;

    /**
     * Only as long as the run can plausibly last. Unlike the summary's lock,
     * this one is not protecting a row from a competing write: it only stops a
     * double press, so it can be dropped soon after the answer.
     */
    public int $uniqueFor = 1250;

    public function __construct(
        public readonly ?int $requestedBy = null,
        public readonly string $runId = '',
        public readonly ?ConsolidationFocus $focus = null,
    ) {
        $this->reportProgressTo(
            $requestedBy,
            $runId,
            'tags',
            RunSubject::of('tag-vocabulary', 'consolidate'),
        );
    }

    public function handle(TagConsolidator $consolidator): void
    {
        $this->reportProgress(RunState::Running);

        try {
            $proposal = $consolidator->propose($this->focus, function (array $step): void {
                // Each call re-says what the run is doing, so a segmented run
                // over a slow model shows movement instead of a spinner that
                // says nothing for the whole time. The payload is constant-size
                // on purpose: step and total, never the tags.
                $this->reportProgress(RunState::Running, [
                    'step' => $step['kind'],
                    'segment' => $step['step'],
                    'segments' => $step['total'],
                    'tags' => $step['tags'],
                ]);
            });
        } catch (Throwable $e) {
            if (! $e instanceof AiNotConfigured) {
                report($e);
            }

            $context = $this->failureOf($e);

            $this->remember($context);
            $this->reportProgress(RunState::Failed, $context);

            return;
        }

        $context = [
            'provider' => $proposal->provider,
            'model' => $proposal->model,
            'strategy' => $this->focus?->strategy->value,
            'term' => $this->focus?->term,
        ];

        // The answer is kept where the re-read can reach it, so the person
        // reviewing it is not made to wait on the model a second time — and the
        // event carries only a count, because, as for every run, the event is a
        // nudge: what the groups *are* is read from the run, not from a
        // broadcast.
        $this->remember([
            ...$context,
            'groups' => array_map(static fn ($group): array => [
                'canonical' => $group->canonical->slug,
                'duplicates' => array_map(static fn ($tag): string => $tag->slug, $group->duplicates),
                'reason' => $group->reason,
            ], $proposal->groups),
            'stamp' => $consolidator->stamp(),
        ]);

        $this->reportProgress(RunState::Finished, ['groups' => count($proposal->groups), ...$context]);
    }

    /**
     * Keep the run's outcome under its id, so a request that arrives after the
     * worker finished — always, now — finds what happened without asking the
     * model.
     *
     * Written through the same TTL as the read, so a failed run leaves its
     * reason readable for an hour and then disappears with nothing to sweep.
     *
     * @param  array<string, mixed>  $context
     */
    private function remember(array $context, RunState $state = RunState::Finished): void
    {
        if ($this->runId === '') {
            return;
        }

        Cache::put(
            TagConsolidationController::cacheKey($this->runId),
            ['state' => $state->value, ...$context],
            TagConsolidationController::PROPOSAL_TTL_SECONDS,
        );
    }

    /**
     * What a failure is, in the client's vocabulary: a stable reason where one
     * exists, the vendor's own words otherwise.
     *
     * @return array{state: string, reason: string, message: ?string}
     */
    private function failureOf(Throwable $e): array
    {
        if ($e instanceof AiNotConfigured) {
            return ['state' => RunState::Failed->value, 'reason' => 'not_configured', 'message' => __('ai.not_configured')];
        }

        if ($this->timedOut($e)) {
            return ['state' => RunState::Failed->value, 'reason' => 'timed_out', 'message' => __('ai.model_timed_out')];
        }

        return ['state' => RunState::Failed->value, 'reason' => $e->getMessage(), 'message' => null];
    }

    /**
     * A cURL timeout is a `ConnectException`, which the runner does not
     * translate: the client already says "the provider could not be reached",
     * which is the wrong sentence for "it was reachable and took too long".
     * Any other failure keeps the vendor's own words, the way the connection
     * tester does, because they name which of URL, key or model is at fault.
     */
    private function timedOut(Throwable $e): bool
    {
        return str_contains($e->getMessage(), 'timed out') || $e->getCode() === 28;
    }

    /**
     * The worker gave up. Reported so a person watching is not left with a
     * spinner and no answer.
     */
    public function failed(?Throwable $e): void
    {
        $context = $e === null
            ? ['state' => RunState::Failed->value, 'reason' => __('ai.connection_failed'), 'message' => null]
            : $this->failureOf($e);

        $this->remember($context);

        $this->reportProgress(RunState::Failed, $context);
    }
}
