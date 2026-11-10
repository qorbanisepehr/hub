<?php

namespace App\Domains\Tagging\Services;

use App\Domains\Ai\Services\AiAgentRunner;
use App\Domains\Ai\Value\AiRun;
use App\Domains\Tagging\Ai\TagConsolidationAgent;
use App\Domains\Tagging\Enums\ConsolidationStrategy;
use App\Domains\Tagging\Models\Tag;
use App\Domains\Tagging\Value\ConsolidationFocus;
use App\Domains\Tagging\Value\TagMergeGroup;
use App\Domains\Tagging\Value\TagMergeProposal;
use App\Domains\Tagging\Value\TagMergeResult;
use Closure;
use Illuminate\Support\Facades\DB;

/**
 * Turns the hub's tag vocabulary into merge proposals, and applies the ones a
 * person accepts.
 *
 * The proposal is deliberately not stored. It is a pure function of the
 * vocabulary as it stands — same tags in, same groups out — so holding it as a
 * server resource on the proposing path would only create state to expire: a
 * "pending proposal" that can go stale, a lock to release, a cleanup job.
 * Instead `propose()` hands the groups to its caller and `accept()` is a
 * command that carries them back, where they are *re-validated* against the
 * live tags. Nothing the client sends is trusted: a slug that no longer exists
 * is dropped, a tag named in two groups is claimed once, and a group left with
 * no duplicates is discarded. A client that closed the tab simply has nothing
 * to action.
 *
 * Large registries are read in segments rather than truncated. The prompt used
 * to carry as many tags as fit in one call, which failed in the two ways a
 * ceiling always fails: on a machine slow enough to need the time (an 8 GB
 * model on a 4 GB GPU reading the whole list) the single call timed out and the
 * run was lost; on a vocabulary too big for the budget the tail was silently
 * dropped, which is the one part of the registry the person was asking about.
 * Now the vocabulary is walked most-used first in spans that fit one call, each
 * span answered separately, and a final reconcile pass folds a group whose
 * canonical another segment already merged into a duplicate of that canonical.
 * Strong local models can also see one shared prefix of the registry with every
 * segment (`inventory.reference`), which is what lets a segment know a tag
 * `قرارداد` exists elsewhere and leave it alone rather than merge it inside its
 * own slice.
 *
 * The model only ever *names* existing slugs — it cannot invent a tag — so the
 * dangerous failure mode is not a fabricated row but a bad merge, which is why
 * the accept path is where the care lives.
 */
final class TagConsolidator
{
    /**
     * How long one model call may take, in seconds.
     *
     * The model is now asked about a slice, not the whole registry, so the
     * ceiling that used to be one call's is a segment's. Still generous enough
     * to cover a cold local model load, because the alternative — killing a run
     * that was about to answer — pays the whole cost again.
     */
    private const TIMEOUT_SECONDS = 240;

    /**
     * How many characters of vocabulary one call may carry.
     *
     * Sized for the slow local provider this hub runs on. The prompt tokens on
     * a 12B model are re-read for every generated token, so the time to answer
     * is roughly linear in prompt size: the same question over a quarter of the
     * list answers in about a quarter of the time, which is what turns a run
     * that timed out at five minutes into several runs that finish. It is a
     * segment budget now, not a truncation point — every tag is still read.
     */
    private const SEGMENT_CHAR_BUDGET = 6000;

    /**
     * How much of the registry a segment sees before its own slice.
     *
     * Only sent when the segments would be incomplete on their own: a slice
     * that cannot see `قرارداد` in its own lines might merge two tags that
     * belong under it into each other. The reference is the most-used tags —
     * the ones a duplicate is likely to be a variant of — capped so it never
     * undoes the point of segmenting. It is an aid, not the subject: the
     * reconcile pass is what guarantees a segment's canonical can be folded
     * again, so a model that ignores the reference is not wrong, only less
     * tidy.
     */
    private const REFERENCE_CHAR_BUDGET = 2500;

    /**
     * @param  (Closure(array<string, mixed>): void)|null  $onStep  called as each
     *                                                              model call starts, with a
     *                                                              constant-size description of
     *                                                              it (kind, step, total, tags)
     */
    public function __construct(
        private readonly AiAgentRunner $runner,
        private readonly TagService $tags,
    ) {}

    /**
     * Ask the model for merge groups and keep only the ones the vocabulary
     * can actually honour.
     *
     * The focus narrows what the model is shown *and* what it is allowed to
     * name: a focused run's answer about a word is the same kind of answer as
     * a whole-registry one, so the same normalisation applies — only a smaller
     * vocabulary goes in.
     *
     * The run's own token says what a client is allowed to claim. A proposal
     * read from a cached run is still a proposal *of those tags* — but read
     * before a merge landed, it names slugs that no longer exist, and the
     * accept path would silently drop them. So the stamp is the newest tag's
     * write time: a client holding it can tell the groups are about a
     * vocabulary somebody has since changed, and ask again instead of
     * offering a merge that will not happen.
     */
    public function stamp(): int
    {
        $newest = Tag::query()->max('updated_at');

        return $newest === null || $newest === '' ? 0 : (int) strtotime((string) $newest);
    }

    /**
     * @param  (Closure(array<string, mixed>): void)|null  $onStep
     */
    public function propose(?ConsolidationFocus $focus = null, ?Closure $onStep = null): TagMergeProposal
    {
        $focus ??= new ConsolidationFocus(ConsolidationStrategy::Balanced);

        $inventory = array_values($focus->narrow($this->tags->inventory()));

        // A term that matches nothing is answered without a model call: there
        // is nothing to ask about, and spending a run to be told "no groups"
        // would make an unknown word look like a finished pass over the
        // registry.
        if ($focus->term !== null && $inventory === []) {
            return new TagMergeProposal([], '', null);
        }

        if ($inventory === []) {
            return new TagMergeProposal([], '', null);
        }

        $priced = array_map(
            fn (Tag $tag): array => ['tag' => $tag, 'cost' => self::cost($tag)],
            $inventory,
        );

        /** @var list<array{index: int, count: int}> $spans */
        $spans = $this->spans($priced);

        if (count($spans) === 1) {
            // The common case, unchanged: a registry that fits one call is
            // asked one question, and the answer is reported with no step
            // narration — there is only one step and a person can see it.
            $run = $this->ask($this->prompt($inventory), $focus);

            return new TagMergeProposal(
                groups: $this->normalize($this->groupsFrom($run), $inventory),
                provider: $run->provider,
                model: $run->model,
            );
        }

        return $this->proposeInSegments($inventory, $spans, $focus, $onStep);
    }

    /**
     * Read the registry in segments, then reconcile what they chose.
     *
     * Provider and model are taken from the first segment that answered: every
     * extra call is the same agent and the same binding, and a person reading
     * the proposal only needs to know which model wrote it. A refused
     * connection on a later segment fails the whole run rather than returning a
     * proposal stitched from what happened to come back — a half-read registry
     * offered as "the answer" is a worse experience than a clear failure.
     *
     * @param  list<Tag>  $inventory
     * @param  list<array{index: int, count: int}>  $spans
     * @param  (Closure(array<string, mixed>): void)|null  $onStep
     */
    private function proposeInSegments(
        array $inventory,
        array $spans,
        ConsolidationFocus $focus,
        ?Closure $onStep,
    ): TagMergeProposal {
        $reference = $this->reference($inventory);
        $total = count($spans) + 1;
        $raw = [];
        $provider = '';
        $model = null;
        $step = 0;

        foreach ($spans as $span) {
            $step++;
            $slice = array_slice($inventory, $span['index'], $span['count']);

            $onStep?->__invoke([
                'kind' => 'segment',
                'step' => $step,
                'total' => $total,
                'tags' => count($slice),
            ]);

            $run = $this->ask($this->prompt($slice, $reference === '' ? null : $reference), $focus);

            if ($step === 1) {
                $provider = $run->provider;
                $model = $run->model;
            }

            foreach ($this->groupsFrom($run) as $group) {
                $raw[] = $group;
            }
        }

        $groups = $this->normalize($raw, $inventory);

        if ($groups !== []) {
            $step++;

            $onStep?->__invoke([
                'kind' => 'reconcile',
                'step' => $step,
                'total' => $total,
                'tags' => count($groups),
            ]);

            $run = $this->ask($this->reconcilePrompt($groups), $focus);
            $groups = $this->reconcile($groups, $this->groupsFrom($run));
        }

        return new TagMergeProposal($groups, $provider, $model);
    }

    /**
     * Apply the reconciler's verdict on canonicals the segments chose apart.
     *
     * The reconciler answers per canonical row it was shown, and each entry is a
     * membership statement: `canonical` is the tag to keep, and everything in
     * `duplicates` joins it, whatever group they live in. An entry that names a
     * slug the plan does not have is dropped rather than trusted — a
     * hallucinated join must not invent a merge.
     *
     * A group that loses its canonical is dissolved: its remaining tags join the
     * group that now owns the old canonical, so a chain (`a` inside `b`, `b`
     * inside `c`) merges every tag into the root instead of deleting one that
     * something else still points at.
     *
     * @param  list<TagMergeGroup>  $groups
     * @param  list<array{canonical: string, duplicates: list<string>, reason: string}>  $raw
     * @return list<TagMergeGroup>
     */
    private function reconcile(array $groups, array $raw): array
    {
        /** @var array<string, int> $groupOf every slug a group claims, canonical or duplicate */
        $groupOf = [];

        foreach ($groups as $index => $group) {
            $groupOf[$group->canonical->slug] = $index;

            foreach ($group->duplicates as $duplicate) {
                $groupOf[$duplicate->slug] = $index;
            }
        }

        /** @var array<int, TagMergeGroup|true> $plan `true` marks a group dissolved into another */
        $plan = $groups;

        foreach ($raw as $entry) {
            $owner = $groupOf[$entry['canonical']] ?? null;

            if ($owner === null) {
                continue;
            }

            $merged = [$groups[$owner]->canonical, ...$groups[$owner]->duplicates];

            /** @var list<int> $folded other groups whose tags join this one */
            $folded = [];

            foreach ($entry['duplicates'] as $slug) {
                $target = $groupOf[$slug] ?? null;

                if ($target === null) {
                    continue;
                }

                if ($target !== $owner) {
                    $folded[] = $target;

                    foreach ([$groups[$target]->canonical, ...$groups[$target]->duplicates] as $tag) {
                        $merged[] = $tag;
                    }
                }
            }

            if ($folded === []) {
                continue;
            }

            $keeper = $groups[$owner]->canonical;
            $seen = [$keeper->slug => true];
            $duplicates = [];

            foreach ($merged as $tag) {
                if (! isset($seen[$tag->slug])) {
                    $seen[$tag->slug] = true;
                    $duplicates[] = $tag;
                }
            }

            $plan[$owner] = new TagMergeGroup($keeper, $duplicates, $entry['reason'] !== '' ? $entry['reason'] : $groups[$owner]->reason);

            foreach ($folded as $index) {
                $plan[$index] = true;
            }

            foreach ($merged as $tag) {
                $groupOf[$tag->slug] = $owner;
            }
        }

        return array_values(array_filter(
            $plan,
            static fn (int $index): bool => ! isset($plan[$index]) || $plan[$index] !== true,
            ARRAY_FILTER_USE_KEY,
        ));
    }

    /**
     * The shared prefix every segment sees, when the registry needs segments
     * at all.
     *
     * Deliberately the part the segments all have in common — the most-used
     * tags — and not the segment's own slice repeated back to it.
     *
     * @param  list<Tag>  $inventory
     */
    private function reference(array $inventory): string
    {
        if (count($inventory) === 0) {
            return '';
        }

        $lines = [];
        $length = 0;

        foreach ($inventory as $tag) {
            $line = self::line($tag);
            $cost = mb_strlen($line) + 1;

            if ($length + $cost > self::REFERENCE_CHAR_BUDGET) {
                break;
            }

            $lines[] = $line;
            $length += $cost;
        }

        return implode("\n", $lines);
    }

    /**
     * Split the priced inventory into spans that fit one call.
     *
     * Greedy by characters rather than by tag count: the cost of a tag is its
     * name, slug and count, and fifty long project names are not fifty short
     * ones. Every span keeps at least one tag, so a tag whose line alone
     * exceeds the budget is asked about in its own call rather than skipped —
     * odd, but still read, which is the whole promise of not truncating.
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
     * One model call, with the run knobs every pass shares.
     */
    private function ask(string $prompt, ConsolidationFocus $focus): AiRun
    {
        return $this->runner->run(
            key: TagConsolidationAgent::REGISTRY_KEY,
            prompt: $prompt,
            agentClass: TagConsolidationAgent::class,
            settings: [
                'timeout' => self::TIMEOUT_SECONDS,
                'strategy' => $focus->strategy->value,
                'term' => $focus->term,
            ],
        );
    }

    /**
     * What one tag costs the prompt: the line it is written as, plus its
     * newline. Measured from the same template {@see prompt()} uses, so the
     * plan and the text cannot disagree about how large a segment is.
     */
    private static function cost(Tag $tag): int
    {
        return mb_strlen(self::line($tag)) + 1;
    }

    /**
     * Merge the accepted groups, hard: attachments move to the canonical tag
     * and the duplicates are deleted, with no alias and no memory of the
     * merge. A tag that was already deleted, or named in two groups, is
     * dropped rather than reconciled — a decision made against a stale
     * proposal must not resurrect or double-merge anything.
     *
     * @param  list<array{canonical: string, duplicates: list<string>}>  $groups
     */
    public function merge(array $groups): TagMergeResult
    {
        $bySlug = $this->bySlug($this->tags->inventory());

        $claimed = [];
        $valid = [];

        foreach ($groups as $group) {
            $canonical = $bySlug[(string) ($group['canonical'] ?? '')] ?? null;

            if ($canonical === null || isset($claimed[$canonical->slug])) {
                continue;
            }

            $duplicateIds = [];
            $duplicateSlugs = [];

            foreach (array_values((array) ($group['duplicates'] ?? [])) as $slug) {
                $tag = $bySlug[(string) $slug] ?? null;

                if ($tag === null || $tag->slug === $canonical->slug || isset($claimed[$tag->slug])) {
                    continue;
                }

                $duplicateIds[] = $tag->id;
                $duplicateSlugs[] = $tag->slug;
                $claimed[$tag->slug] = true;
            }

            if ($duplicateIds === []) {
                continue;
            }

            $claimed[$canonical->slug] = true;

            $valid[] = [
                'canonical_id' => $canonical->id,
                'canonical' => $canonical->slug,
                'duplicate_ids' => $duplicateIds,
                'duplicates' => $duplicateSlugs,
            ];
        }

        if ($valid === []) {
            return new TagMergeResult([], 0);
        }

        $moved = 0;

        DB::transaction(function () use ($valid, &$moved): void {
            foreach ($valid as $group) {
                $moved += $this->repoint($group['canonical_id'], $group['duplicate_ids']);
            }
        });

        return new TagMergeResult(
            array_map(static fn (array $group): array => [
                'canonical' => $group['canonical'],
                'duplicates' => $group['duplicates'],
            ], $valid),
            $moved,
        );
    }

    /**
     * The vocabulary as the block the model reads: count, name and slug, one
     * tag per line, most-used first.
     *
     * The count is what lets the model choose the canonical tag a person would
     * search for; the slug is what the answer must echo. Names alone would be
     * ambiguous the moment two tags share a label in different scripts.
     *
     * A segment that is not the whole registry may also be handed the shared
     * reference: what the person is told is that it is *elsewhere* in the
     * registry, so the segment leaves those tags alone and lets the reconcile
     * pass handle them, instead of merging them inside its own slice.
     *
     * @param  list<Tag>  $inventory
     */
    private function prompt(array $inventory, ?string $reference = null): string
    {
        $lines = [
            $reference === null
                ? 'TAG VOCABULARY (count | name | slug), most-used first:'
                : 'TAG VOCABULARY — THIS SEGMENT (count | name | slug), most-used first:',
        ];

        foreach ($inventory as $tag) {
            $lines[] = self::line($tag);
        }

        if ($reference !== null) {
            $lines[] = '';
            $lines[] = 'ALSO IN THE REGISTRY (names only, not part of this segment). Tags here are out of scope for this segment: do not merge them, and do not fold a segment tag into one of them — a later pass reconciles across segments:';
            $lines[] = $reference;
        }

        return implode("\n", $lines);
    }

    /**
     * The reconciler's read: the canonicals the segments chose, so a tag one
     * segment folded into `X` and another made its own canonical can be answered
     * as one group.
     *
     * @param  list<TagMergeGroup>  $groups
     */
    private static function line(Tag $tag): string
    {
        return sprintf('%d | %s | %s', (int) $tag->taggables_count, $tag->name, $tag->slug);
    }

    private function reconcilePrompt(array $groups): string
    {
        $lines = ['CANONICAL TAGS CHOSEN BY SEPARATE SEGMENTS (count | name | slug). Each row is a canonical tag from one segment:'];

        foreach ($groups as $group) {
            $lines[] = self::line($group->canonical);
        }

        return implode("\n", $lines);
    }

    /**
     * The run's `groups` as plain triples, or an empty list when the model
     * answered in a shape this reader does not recognise.
     *
     * Deliberately forgiving about the wrapper but strict about the members:
     * a group with no canonical, or no duplicates left after trimming, is
     * dropped here rather than surviving to be rejected later, so everything
     * downstream can assume the shape.
     *
     * @return list<array{canonical: string, duplicates: list<string>, reason: string}>
     */
    private function groupsFrom(AiRun $run): array
    {
        $raw = $run->structured['groups'] ?? null;

        if (! is_array($raw)) {
            return [];
        }

        $groups = [];

        foreach ($raw as $group) {
            if (! is_array($group)) {
                continue;
            }

            $canonical = is_string($group['canonical'] ?? null) ? trim($group['canonical']) : '';

            $duplicates = [];

            foreach ((array) ($group['duplicates'] ?? []) as $duplicate) {
                if (is_string($duplicate) && trim($duplicate) !== '') {
                    $duplicates[] = trim($duplicate);
                }
            }

            if ($canonical === '' || $duplicates === []) {
                continue;
            }

            $groups[] = [
                'canonical' => $canonical,
                'duplicates' => $duplicates,
                'reason' => is_string($group['reason'] ?? null) ? trim($group['reason']) : '',
            ];
        }

        return $groups;
    }

    /**
     * Keep only the proposals the live vocabulary can honour, and make each
     * tag belong to at most one group.
     *
     * The model is asked not to name a slug twice, which is not the same as
     * it being unable to: a tag that appears as the canonical of one group and
     * the duplicate of another would otherwise be both kept and deleted. First
     * group wins, and everything it claims is off the table for the rest — a
     * deterministic rule for an answer that can disagree with itself.
     *
     * @param  list<array{canonical: string, duplicates: list<string>, reason: string}>  $groups
     * @param  list<Tag>  $inventory
     * @return list<TagMergeGroup>
     */
    private function normalize(array $groups, array $inventory): array
    {
        $bySlug = $this->bySlug($inventory);

        $claimed = [];
        $normalized = [];

        foreach ($groups as $group) {
            $canonical = $bySlug[$group['canonical']] ?? null;

            if ($canonical === null || isset($claimed[$canonical->slug])) {
                continue;
            }

            $duplicates = [];

            foreach ($group['duplicates'] as $slug) {
                $tag = $bySlug[$slug] ?? null;

                if ($tag === null || $tag->slug === $canonical->slug || isset($claimed[$tag->slug])) {
                    continue;
                }

                $duplicates[] = $tag;
                $claimed[$tag->slug] = true;
            }

            if ($duplicates === []) {
                continue;
            }

            $claimed[$canonical->slug] = true;

            $normalized[] = new TagMergeGroup($canonical, $duplicates, $group['reason']);
        }

        return $normalized;
    }

    /**
     * Move every attachment from the duplicate tags onto the canonical tag,
     * then delete the duplicates.
     *
     * `insertOrIgnore` rather than an update for a reason that only shows on a
     * real database: the pivot's unique key is (tag_id, taggable_type,
     * taggable_id), so an entity already carrying both the canonical and a
     * duplicate would make a plain update collide with itself. The ignore keeps
     * the canonical's own row and drops the duplicate's, which is the whole
     * intent — one tag per entity.
     *
     * @param  list<int>  $duplicateIds
     * @return int the number of duplicate attachment rows folded in
     */
    private function repoint(int $canonicalId, array $duplicateIds): int
    {
        $pivots = DB::table('taggables')
            ->whereIn('tag_id', $duplicateIds)
            ->get(['taggable_type', 'taggable_id']);

        if ($pivots->isNotEmpty()) {
            $now = now();

            DB::table('taggables')->insertOrIgnore(
                $pivots->map(static fn (object $pivot): array => [
                    'tag_id' => $canonicalId,
                    'taggable_type' => $pivot->taggable_type,
                    'taggable_id' => $pivot->taggable_id,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])->all(),
            );
        }

        DB::table('taggables')->whereIn('tag_id', $duplicateIds)->delete();
        Tag::query()->whereIn('id', $duplicateIds)->delete();

        return $pivots->count();
    }

    /**
     * @param  list<Tag>  $inventory
     * @return array<string, Tag>
     */
    private function bySlug(array $inventory): array
    {
        $bySlug = [];

        foreach ($inventory as $tag) {
            $bySlug[$tag->slug] = $tag;
        }

        return $bySlug;
    }
}
