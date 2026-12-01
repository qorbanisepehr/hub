<?php

namespace App\Domains\Tagging\Jobs;

use App\Domains\Ai\Concerns\ExplainsAiFailure;
use App\Domains\Ai\Exceptions\AiNotConfigured;
use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\Tagging\Controllers\TagSuggestionController;
use App\Domains\Tagging\Services\MeetingTagSuggester;
use App\Support\Realtime\Concerns\ReportsRunProgress;
use App\Support\Realtime\RunState;
use App\Support\Realtime\Value\RunSubject;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Cache;
use Throwable;

/**
 * Name the tags one meeting is about, on a worker (T10 / دور ۳).
 *
 * Queued for the consolidation's reason: a local model reading a vocabulary
 * and a meeting is not a request-length thing to do, and the run's events
 * say when the answer is worth reading. The answer is kept in the run's
 * cache — the re-read after the event must not ask the model again.
 *
 * Uniqueness is per (meeting, person): the proposal job's reasoning both
 * ways. Two people suggesting for the same meeting each get their own run,
 * because the vocabulary may have moved between the two presses; the same
 * person pressing twice before the first answers is a duplicate. The
 * suggestion writes nothing, so there is no row to guard — only the model
 * spend and the person's attention.
 */
class SuggestMeetingTagsJob implements ShouldBeUnique, ShouldQueue
{
    use Queueable;
    use ReportsRunProgress;
    use ExplainsAiFailure;

    /**
     * Room for every segment in the plan, on the consolidation's sizing:
     * a registry that needs N calls needs N times the per-call ceiling.
     */
    public int $timeout = 1200;

    public int $tries = 1;

    /** Only as long as the run can plausibly last — this is a double-press guard. */
    public int $uniqueFor = 1250;

    public function __construct(
        public readonly int $meetingId,
        public readonly ?int $requestedBy = null,
        public readonly string $runId = '',
    ) {
        $this->reportProgressTo(
            $requestedBy,
            $runId,
            // Its own channel, not the consolidation's `tags`: the AI
            // activity dialog reads an agent off the channel, so a suggest
            // run riding the consolidation's channel would introduce itself
            // as a merge proposal on every screen that shows activity.
            'tag-suggestions',
            RunSubject::of('board-meeting', $meetingId),
        );
    }

    /**
     * The meeting and the person, so the uniqueness lock treats two people
     * as two requests and one person's double press as one.
     */
    public function uniqueId(): string
    {
        return $this->meetingId.'|'.($this->requestedBy ?? '');
    }

    public function handle(MeetingTagSuggester $suggester): void
    {
        $meeting = BoardMeeting::query()->find($this->meetingId);

        // The meeting was deleted between the press and the worker: a
        // suggestion for a row nobody can open would be an answer looking
        // for its question, so the run settles as failed instead.
        if ($meeting === null) {
            $context = ['state' => RunState::Failed->value, 'reason' => 'not_found', 'message' => null];

            $this->remember($context);
            $this->reportProgress(RunState::Failed, $context);

            return;
        }

        $this->reportProgress(RunState::Running);

        try {
            $suggestion = $suggester->suggest(
                $meeting,
                function (array $step): void {
                    // Constant-size on purpose, like the consolidation's
                    // step events: step and total, never the tags.
                    $this->reportProgress(RunState::Running, [
                        'step' => $step['kind'],
                        'segment' => $step['step'],
                        'segments' => $step['total'],
                        'tags' => $step['tags'],
                    ]);
                },
            );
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
            'provider' => $suggestion->provider,
            'model' => $suggestion->model,
        ];

        $this->remember([
            ...$context,
            'tags' => $suggestion->tags,
        ]);

        // A count in the event, never the tags themselves: as for every
        // run, the event is a nudge — what the answer *is* is read from the
        // run, not from a broadcast.
        $this->reportProgress(RunState::Finished, ['tags' => count($suggestion->tags), ...$context]);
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

    /**
     * Keep the run's outcome under its id, so a request that arrives after
     * the worker finished finds what happened without asking the model —
     * through the same TTL as the read, so a failed run leaves its reason
     * readable for an hour and then disappears with nothing to sweep.
     *
     * @param  array<string, mixed>  $context
     */
    private function remember(array $context, RunState $state = RunState::Finished): void
    {
        if ($this->runId === '') {
            return;
        }

        Cache::put(
            TagSuggestionController::cacheKey($this->runId),
            ['state' => $state->value, ...$context],
            TagSuggestionController::SUGGESTION_TTL_SECONDS,
        );
    }
}
