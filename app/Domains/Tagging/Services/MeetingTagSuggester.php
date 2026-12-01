<?php

namespace App\Domains\Tagging\Services;

use App\Domains\Ai\Services\AiAgentRunner;
use App\Domains\Ai\Value\AiRun;
use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\Tagging\Ai\MeetingTagSuggestionAgent;
use App\Domains\Tagging\Models\Tag;
use App\Domains\Tagging\Value\MeetingTagSuggestion;
use Closure;

/**
 * Names the tags one meeting is about, from the vocabulary the hub already
 * carries (T10 / دور ۳).
 *
 * The model can never invent a tag: it is shown existing slugs and its
 * answer is validated twice on the way back — once against the vocabulary
 * (an echoed slug that does not exist is dropped, not created), once through
 * {@see TagService::canonicalize()}, which folds a near-spelled echo onto
 * the tag it meant. What leaves this service is live pairs a person can
 * tick onto the meeting; what lands on the meeting is still the person's
 * decision, made in the same editor the summary's tag decision lives in.
 *
 * Large vocabularies are read in segments rather than truncated, for the
 * reason the consolidator's docblock gives at length: a ceiling that cuts
 * the tail off silently hides tags from the one run whose job is to see
 * them. Segments here are even simpler than merges — each slice answers
 * "which of THESE is this meeting about?", and the union of the answers is
 * the suggestion, because a tag two segments both pick is one tag, not a
 * conflict needing reconciliation.
 */
final class MeetingTagSuggester
{
    /**
     * How long one model call may take, in seconds.
     *
     * The consolidation segment ceiling; the reasoning is the same —
     * generous enough to cover a cold local model load, because killing a
     * run that was about to answer pays the whole cost again.
     */
    private const TIMEOUT_SECONDS = 240;

    /**
     * How many characters of vocabulary one call may carry.
     *
     * The consolidation segment budget, kept identical so both
     * vocabulary-reading agents pay the same per-call time on the same
     * runtime — the budget is sized for that machine, not for this agent.
     */
    private const SEGMENT_CHAR_BUDGET = 6000;

    /**
     * How much of the minutes one call carries.
     *
     * Not a truncation anyone reads silently from the person's side: the
     * record itself is untouched, and the ask is "which tags is this
     * meeting about", which the opening of a long record answers as well
     * as its tail. The marker says the read stopped, so the model is not
     * left believing it saw the whole meeting.
     */
    private const MINUTES_CHAR_BUDGET = 4000;

    /** The ceiling the agent's own instructions already promise. */
    private const MAX_TAGS = 8;

    /**
     * @param  (Closure(array<string, mixed>): void)|null  $onStep  called as each
     *                                                              model call starts, with a
     *                                                              constant-size description of it
     */
    public function __construct(
        private readonly AiAgentRunner $runner,
        private readonly TagService $tags,
    ) {}

    /**
     * @param  (Closure(array<string, mixed>): void)|null  $onStep
     */
    public function suggest(BoardMeeting $meeting, ?Closure $onStep = null): MeetingTagSuggestion
    {
        $inventory = $this->tags->inventory();

        // An empty vocabulary has nothing to suggest, and spending a model
        // run to be told so would make an untagged hub look busy.
        if ($inventory === []) {
            return new MeetingTagSuggestion([], '', null);
        }

        $priced = array_map(
            static fn (Tag $tag): array => ['tag' => $tag, 'cost' => mb_strlen(self::line($tag)) + 1],
            $inventory,
        );

        /** @var list<array{index: int, count: int}> $spans */
        $spans = $this->spans($priced);

        $minutes = $this->meetingOf($meeting);
        $provider = '';
        $model = null;
        $step = 0;
        $collected = [];

        foreach ($spans as $span) {
            $step++;

            $slice = array_slice($inventory, $span['index'], $span['count']);

            $onStep?->__invoke([
                'kind' => 'segment',
                'step' => $step,
                'total' => count($spans),
                'tags' => count($slice),
            ]);

            $run = $this->runner->run(
                key: MeetingTagSuggestionAgent::REGISTRY_KEY,
                prompt: $this->prompt($minutes, $slice),
                agentClass: MeetingTagSuggestionAgent::class,
                settings: ['timeout' => self::TIMEOUT_SECONDS],
            );

            if ($step === 1) {
                // Every segment is the same agent and the same binding; a
                // person reading the suggestion needs one attribution, and
                // the first call is as true as any.
                $provider = $run->provider;
                $model = $run->model;
            }

            foreach ($this->tagsFrom($run) as $slug) {
                $collected[$slug] = true;
            }
        }

        return new MeetingTagSuggestion(
            $this->snap(array_keys($collected), $inventory),
            $provider,
            $model,
        );
    }

    /**
     * The model's echoes as live pairs, dropping everything it invented.
     *
     * Canonicalize first folds a near-spelled echo onto the tag it meant;
     * the live-slug filter after it is the harder rule the suggestion needs
     * and the sync paths do not: a slug the vocabulary does not carry dies
     * here rather than becoming a tag on the meeting's next save, because
     * this run's whole promise is that it cannot create.
     *
     * @param  list<string>  $slugs
     * @param  list<Tag>  $inventory
     * @return list<array{name: string, slug: string}>
     */
    private function snap(array $slugs, array $inventory): array
    {
        if ($slugs === []) {
            return [];
        }

        $live = [];

        foreach ($inventory as $tag) {
            $live[$tag->slug] = true;
        }

        $canonical = $this->tags->canonicalize(array_map(
            static fn (string $slug): array => ['name' => $slug, 'slug' => $slug],
            $slugs,
        ));

        $snapped = [];

        foreach ($canonical as $pair) {
            if (isset($live[$pair['slug']])) {
                $snapped[$pair['slug']] = $pair;
            }
        }

        return array_values(array_slice($snapped, 0, self::MAX_TAGS));
    }

    /**
     * The meeting as the model reads it: title, then minutes within the
     * budget, with a marker when the read stopped early.
     */
    private function meetingOf(BoardMeeting $meeting): string
    {
        $title = trim((string) $meeting->title);
        $minutes = trim((string) $meeting->minutes);

        if (mb_strlen($minutes) > self::MINUTES_CHAR_BUDGET) {
            $minutes = mb_substr($minutes, 0, self::MINUTES_CHAR_BUDGET).'…';
        }

        if ($title !== '' && $minutes !== '') {
            return "TITLE: {$title}\n\nMINUTES:\n{$minutes}";
        }

        return $minutes !== '' ? $minutes : "TITLE: {$title}";
    }

    /**
     * @param  list<Tag>  $slice
     */
    private function prompt(string $meeting, array $slice): string
    {
        $lines = [
            'MEETING:',
            $meeting,
            '',
            'TAG VOCABULARY (count | name | slug), most-used first:',
        ];

        foreach ($slice as $tag) {
            $lines[] = self::line($tag);
        }

        return implode("\n", $lines);
    }

    private static function line(Tag $tag): string
    {
        return sprintf('%d | %s | %s', (int) $tag->taggables_count, $tag->name, $tag->slug);
    }

    /**
     * Split the priced inventory into spans that fit one call — the
     * consolidation's greedy rule: by characters, never skipping a tag.
     *
     * @param  list<array{tag: Tag, cost: int}>  $priced
     * @return list<array{index: int, count: int}>
     */
    private function spans(array $priced): array
    {
        $spans = [];
        $start = 0;
        $length = 0;

        foreach ($priced as $index => $entry) {
            if ($length > 0 && $length + $entry['cost'] > self::SEGMENT_CHAR_BUDGET) {
                $spans[] = ['index' => $start, 'count' => $index - $start];
                $start = $index;
                $length = 0;
            }

            $length += $entry['cost'];
        }

        if ($priced !== []) {
            $spans[] = ['index' => $start, 'count' => count($priced) - $start];
        }

        return $spans;
    }

    /**
     * The run's `tags` as clean slugs, or an empty list when the model
     * answered in a shape this reader does not recognise.
     *
     * @return list<string>
     */
    private function tagsFrom(AiRun $run): array
    {
        $raw = $run->structured['tags'] ?? null;

        if (! is_array($raw)) {
            return [];
        }

        $slugs = [];

        foreach ($raw as $slug) {
            if (is_string($slug) && trim($slug) !== '') {
                $slugs[] = trim($slug);
            }
        }

        return $slugs;
    }
}
