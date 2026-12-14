<?php

namespace App\Domains\Tagging\Controllers;

use App\Contracts\Authorization;
use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\Tagging\Enums\TaggableType;
use App\Domains\Tagging\Jobs\SuggestMeetingTagsJob;
use App\Support\Realtime\RunState;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

/**
 * The suggestion run's two halves (T10 / دور ۳), shaped exactly like the
 * consolidation's: `store` accepts the run and answers 202 with its id,
 * `suggestion` is a read of the answer the worker cached — never a second
 * model call.
 *
 * Gated twice, like attach: `tag.manage` on the route, and the entity's own
 * update permission inside, because the person asking for suggestions is
 * the person about to edit the meeting's tags (P5). The run writes nothing:
 * the suggestion is a view of the vocabulary against one meeting, and what
 * lands on the meeting is the save the person makes in the editor.
 */
class TagSuggestionController
{
    /** How long a run's answer stays readable, in seconds. */
    public const SUGGESTION_TTL_SECONDS = 3600;

    /**
     * Run keyed by the run's cache. Public and static so the job writes and
     * this controller reads through one spelling.
     */
    public static function cacheKey(string $runId): string
    {
        return 'tag-suggestion:'.$runId;
    }

    public function store(Authorization $authorization, Request $request): JsonResponse
    {
        $validated = $request->validate([
            'taggable_type' => ['required', 'string', 'in:board-meeting'],
            'taggable_id' => ['required', 'integer', 'min:1'],
        ]);

        $meeting = BoardMeeting::query()->findOrFail($validated['taggable_id']);

        if (($permission = TaggableType::updatePermissionFor($validated['taggable_type'])) !== null) {
            $actor = $request->user();

            if ($actor === null) {
                abort(401);
            }

            $authorization->authorize($actor, $permission, $meeting);
        }

        $runId = (string) Str::uuid();

        $job = new SuggestMeetingTagsJob(
            meetingId: (int) $meeting->getKey(),
            requestedBy: $request->user()?->getKey(),
            runId: $runId,
        );

        $job->reportQueued();

        dispatch($job);

        return response()->json([
            'data' => ['run_id' => $runId],
        ], Response::HTTP_ACCEPTED);
    }

    /**
     * The answer to the run named in the query string.
     *
     * A run that is still going, one that failed, and one never seen all
     * answer the same way — 202 with the state — for the consolidation's
     * reason: from the client's point of view "nothing to read yet" is one
     * situation, and a 404 there would read as a bug.
     */
    public function suggestion(Request $request): JsonResponse
    {
        $runId = (string) $request->input('run_id', '');

        $entry = $runId === '' ? null : Cache::get(self::cacheKey($runId));

        if (! is_array($entry)) {
            return response()->json(['data' => ['state' => RunState::Queued->value]], Response::HTTP_ACCEPTED);
        }

        $state = (string) ($entry['state'] ?? RunState::Queued->value);

        if ($state !== RunState::Finished->value) {
            // Same contract as the consolidation's proposal read: the reason
            // and message travel with the state so a polled run fails with the
            // sentence a listening client would have received.
            return response()->json(['data' => [
                'state' => $state,
                'reason' => isset($entry['reason']) ? (string) $entry['reason'] : null,
                'message' => isset($entry['message']) ? (string) $entry['message'] : null,
            ]], Response::HTTP_ACCEPTED);
        }

        return response()->json([
            'data' => [
                'state' => $state,
                'tags' => (array) ($entry['tags'] ?? []),
                'provider' => (string) ($entry['provider'] ?? ''),
                'model' => isset($entry['model']) ? (string) $entry['model'] : null,
            ],
        ]);
    }
}
