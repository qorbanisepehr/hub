<?php

use App\Domains\Ai\Exceptions\AiNotConfigured;
use App\Domains\Ai\Services\AiAgentRunner;
use App\Domains\Ai\Services\AiProviderResolver;
use App\Domains\Ai\Value\AiRun;
use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\Settings\Repositories\SystemSettingsRepositoryInterface;
use App\Domains\Tagging\Ai\TagConsolidationAgent;
use App\Domains\Tagging\Controllers\TagConsolidationController;
use App\Domains\Tagging\Enums\ConsolidationStrategy;
use App\Domains\Tagging\Events\TagMergeAccepted;
use App\Domains\Tagging\Jobs\ProposeTagMergesJob;
use App\Domains\Tagging\Models\Tag;
use App\Domains\Tagging\Services\TagConsolidator;
use App\Domains\Tagging\Services\TagService;
use App\Domains\Tagging\Value\ConsolidationFocus;
use App\Domains\Tagging\Value\TagMergeGroup;
use App\Models\User;
use App\Support\Realtime\RunProgressed;
use App\Support\Realtime\RunState;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Queue;

use function Pest\Laravel\actingAs;

uses(RefreshDatabase::class);

/**
 * The read side of a run, in the shape the worker leaves: the client's re-read
 * is a cache read now, never a second model call, so every GET test starts
 * from a stored answer.
 *
 * @param  list<array{canonical: string, duplicates: list<string>, reason?: string}>  $groups
 */
function storeProposal(string $runId, array $groups, int $stamp = 0): void
{
    Cache::put(TagConsolidationController::cacheKey($runId), [
        'state' => RunState::Finished->value,
        'groups' => $groups,
        'provider' => 'local',
        'model' => 'test-model',
        'strategy' => 'balanced',
        'term' => null,
        'stamp' => $stamp,
    ], 3600);
}

beforeEach(function () {
    seedSummaryProvider();
});

describe('POST /api/tags/consolidate', function () {
    it('forbids a user without tag.manage', function () {
        actingAs(User::factory()->create())
            ->postJson('/api/tags/consolidate')
            ->assertForbidden();
    });

    it('queues the run and answers 202 with its id', function () {
        Queue::fake();

        $user = createUserWithPermissions(['tag.manage']);

        $response = actingAs($user)->postJson('/api/tags/consolidate')->assertStatus(202);

        expect($response->json('data.run_id'))->toBeString()->not->toBe('');

        Queue::assertPushed(
            ProposeTagMergesJob::class,
            fn (ProposeTagMergesJob $job): bool => $job->requestedBy === $user->getKey()
                && $job->runId === $response->json('data.run_id'),
        );
    });

    it('queues every press instead of handing back a run nobody starts', function () {
        // The run used to be `ShouldBeUnique`: a second press was skipped by
        // the lock while the response still named a fresh run id, so the
        // client waited on events that could never arrive. Each press is its
        // own run now.
        Queue::fake();

        $user = createUserWithPermissions(['tag.manage']);

        actingAs($user)->postJson('/api/tags/consolidate')->assertStatus(202);
        actingAs($user)->postJson('/api/tags/consolidate')->assertStatus(202);

        Queue::assertPushed(ProposeTagMergesJob::class, 2);
    });
});

/*
 * The read side: the groups a finished run produced, read at the speed of the
 * server. The model is never asked here — that is the point of the shape.
 */
describe('GET /api/tags/consolidate', function () {
    it('forbids a user without tag.manage', function () {
        actingAs(User::factory()->create())
            ->getJson('/api/tags/consolidate?run_id='.fake()->uuid())
            ->assertForbidden();
    });

    it('reads the finished run without asking the model again', function () {
        Tag::create(['name' => 'پروژه سونگون', 'slug' => 'soongon']);
        Tag::create(['name' => 'پروژه سونگون (فاز ۱)', 'slug' => 'soongon-phase-1']);
        Tag::create(['name' => 'سونگون', 'slug' => 'soongon-short']);

        storeProposal('run-read', [[
            'canonical' => 'soongon',
            'duplicates' => ['soongon-phase-1', 'soongon-short'],
            'reason' => 'یک پروژه‌اند',
        ]], stamp: 1700000000);

        $response = actingAs(createUserWithPermissions(['tag.manage']))
            ->getJson('/api/tags/consolidate?run_id=run-read')
            ->assertOk();

        expect($response->json('data.groups'))->toHaveCount(1)
            ->and($response->json('data.groups.0.canonical.slug'))->toBe('soongon')
            ->and($response->json('data.groups.0.canonical.name'))->toBe('پروژه سونگون')
            ->and(array_column($response->json('data.groups.0.duplicates'), 'slug'))
            ->toBe(['soongon-phase-1', 'soongon-short'])
            ->and($response->json('data.groups.0.reason'))->toBe('یک پروژه‌اند')
            ->and($response->json('data.provider'))->toBe('local')
            ->and($response->json('data.stamp'))->toBe(1700000000);

        TagConsolidationAgent::assertNeverPrompted();
    });

    it('answers 202 while there is nothing to read yet, rather than a 404', function () {
        actingAs(createUserWithPermissions(['tag.manage']))
            ->getJson('/api/tags/consolidate?run_id='.fake()->uuid())
            ->assertStatus(202)
            ->assertJsonPath('data.state', RunState::Queued->value);
    });

    it('answers the same 202 when the run id is missing entirely', function () {
        actingAs(createUserWithPermissions(['tag.manage']))
            ->getJson('/api/tags/consolidate')
            ->assertStatus(202)
            ->assertJsonPath('data.state', RunState::Queued->value);
    });

    it('reads back a failed run as its state and reason, without touching the model', function () {
        Cache::put(TagConsolidationController::cacheKey('run-failed'), [
            'state' => RunState::Failed->value,
            'reason' => 'timed_out',
            'message' => 'پاسخ مدل دیر رسید.',
        ], 3600);

        actingAs(createUserWithPermissions(['tag.manage']))
            ->getJson('/api/tags/consolidate?run_id=run-failed')
            ->assertStatus(202)
            ->assertJsonPath('data.state', RunState::Failed->value)
            // A client that polls instead of listening needs the same reason
            // and sentence the event would have carried.
            ->assertJsonPath('data.reason', 'timed_out')
            ->assertJsonPath('data.message', 'پاسخ مدل دیر رسید.');

        TagConsolidationAgent::assertNeverPrompted();
    });

    it('describes the proposal with the focus the client sent', function () {
        storeProposal('run-focused', []);

        actingAs(createUserWithPermissions(['tag.manage']))
            ->getJson('/api/tags/consolidate?run_id=run-focused&term='.rawurlencode('سونگون').'&strategy=aggressive')
            ->assertOk()
            ->assertJsonPath('data.term', 'سونگون')
            ->assertJsonPath('data.strategy', 'aggressive');
    });

    it('rejects an unknown strategy', function () {
        actingAs(createUserWithPermissions(['tag.manage']))
            ->getJson('/api/tags/consolidate?run_id=run-x&strategy=reckless')
            ->assertUnprocessable();
    });
});

describe('the proposal the worker produced', function () {
    it('returns validated groups, dropping unknown slugs and double-claims', function () {
        Tag::create(['name' => 'پروژه سونگون', 'slug' => 'soongon']);
        Tag::create(['name' => 'پروژه سونگون (فاز ۱)', 'slug' => 'soongon-phase-1']);
        Tag::create(['name' => 'سونگون', 'slug' => 'soongon-short']);

        TagConsolidationAgent::fake([['groups' => [
            [
                'canonical' => 'soongon',
                'duplicates' => ['soongon-phase-1', 'soongon-short', 'ghost'],
                'reason' => 'یک پروژه‌اند',
            ],
            [
                // Its canonical was already claimed as a duplicate above, which
                // would make one tag both kept and deleted — dropped.
                'canonical' => 'soongon-short',
                'duplicates' => ['soongon'],
                'reason' => 'تکراری',
            ],
        ]]]);

        (new ProposeTagMergesJob(null, 'run-normalise'))
            ->handle(app(TagConsolidator::class));

        $response = actingAs(createUserWithPermissions(['tag.manage']))
            ->getJson('/api/tags/consolidate?run_id=run-normalise')
            ->assertOk();

        expect($response->json('data.groups'))->toHaveCount(1)
            ->and($response->json('data.groups.0.canonical.slug'))->toBe('soongon')
            ->and(array_column($response->json('data.groups.0.duplicates'), 'slug'))
            ->toBe(['soongon-phase-1', 'soongon-short'])
            ->and($response->json('data.groups.0.reason'))->toBe('یک پروژه‌اند');
    });

    it('drops a group whose canonical is not a known tag', function () {
        Tag::create(['name' => 'بودجه', 'slug' => 'budget']);

        TagConsolidationAgent::fake([['groups' => [
            ['canonical' => 'does-not-exist', 'duplicates' => ['budget'], 'reason' => 'x'],
        ]]]);

        (new ProposeTagMergesJob(null, 'run-drops'))
            ->handle(app(TagConsolidator::class));

        actingAs(createUserWithPermissions(['tag.manage']))
            ->getJson('/api/tags/consolidate?run_id=run-drops')
            ->assertOk()
            ->assertJsonPath('data.groups', []);
    });

    it('reports nothing to merge as an empty list', function () {
        Tag::create(['name' => 'بودجه', 'slug' => 'budget']);

        TagConsolidationAgent::fake([['groups' => []]]);

        (new ProposeTagMergesJob(null, 'run-empty'))
            ->handle(app(TagConsolidator::class));

        actingAs(createUserWithPermissions(['tag.manage']))
            ->getJson('/api/tags/consolidate?run_id=run-empty')
            ->assertOk()
            ->assertJsonPath('data.groups', []);
    });

    it('sends the whole vocabulary with slugs and usage counts to the model', function () {
        $meeting = BoardMeeting::factory()->create();

        app(TagService::class)->syncTagProposals($meeting, [
            ['name' => 'پروژه سونگون', 'slug' => 'soongon'],
        ]);
        Tag::create(['name' => 'بودجه', 'slug' => 'budget']);

        $sent = null;

        TagConsolidationAgent::fake(function (string $prompt) use (&$sent): array {
            $sent = $prompt;

            return ['groups' => []];
        });

        (new ProposeTagMergesJob(null, 'run-prompt'))
            ->handle(app(TagConsolidator::class));

        expect($sent)
            ->toContain('1 | پروژه سونگون | soongon')
            ->toContain('0 | بودجه | budget');
    });

    it('narrows a focused run to the tags around the term, and says so', function () {
        Tag::create(['name' => 'پروژه سونگون', 'slug' => 'soongon']);
        Tag::create(['name' => 'سونگون', 'slug' => 'soongon-short']);
        Tag::create(['name' => 'بودجه', 'slug' => 'budget']);

        $sent = null;

        TagConsolidationAgent::fake(function (string $prompt) use (&$sent): array {
            $sent = $prompt;

            return ['groups' => []];
        });

        (new ProposeTagMergesJob(null, 'run-term', new ConsolidationFocus(ConsolidationStrategy::Balanced, 'سونگون')))
            ->handle(app(TagConsolidator::class));

        $response = actingAs(createUserWithPermissions(['tag.manage']))
            ->getJson('/api/tags/consolidate?run_id=run-term&term='.rawurlencode('سونگون'))
            ->assertOk();

        expect($sent)
            ->toContain('| soongon-short')
            ->toContain('| soongon')
            ->not->toContain('| budget')
            ->and($response->json('data.term'))->toBe('سونگون')
            ->and($response->json('data.strategy'))->toBe('balanced');
    });

    it('matches a term across Arabic letter variants and half-spaces', function () {
        Tag::create(['name' => 'پروژه سونگون فاز یک', 'slug' => 'soongon-phase']);

        $sent = null;

        TagConsolidationAgent::fake(function (string $prompt) use (&$sent): array {
            $sent = $prompt;

            return ['groups' => []];
        });

        // «ي» and «ك» are the Arabic forms of the same letters, and the
        // half-space between «فاز» and «یک» is not a space.
        (new ProposeTagMergesJob(null, 'run-variants', new ConsolidationFocus(ConsolidationStrategy::Balanced, 'سونگون فازيك')))
            ->handle(app(TagConsolidator::class));

        expect($sent)->toContain('| soongon-phase');
    });

    it('sends the chosen strategy to the model and echoes it back', function () {
        Tag::create(['name' => 'پروژه سونگون', 'slug' => 'soongon']);

        TagConsolidationAgent::fake([['groups' => []]]);

        (new ProposeTagMergesJob(null, 'run-aggressive', new ConsolidationFocus(ConsolidationStrategy::Aggressive)))
            ->handle(app(TagConsolidator::class));

        actingAs(createUserWithPermissions(['tag.manage']))
            ->getJson('/api/tags/consolidate?run_id=run-aggressive&strategy=aggressive')
            ->assertOk()
            ->assertJsonPath('data.strategy', 'aggressive')
            ->assertJsonPath('data.term', null);
    });

    it('answers an empty proposal without spending a model call when nothing matches the focus', function () {
        Tag::create(['name' => 'بودجه', 'slug' => 'budget']);

        TagConsolidationAgent::fake([['groups' => []]]);

        (new ProposeTagMergesJob(null, 'run-ghost', new ConsolidationFocus(ConsolidationStrategy::Balanced, 'ghost')))
            ->handle(app(TagConsolidator::class));

        actingAs(createUserWithPermissions(['tag.manage']))
            ->getJson('/api/tags/consolidate?run_id=run-ghost&term=ghost')
            ->assertOk()
            ->assertJsonPath('data.groups', []);

        TagConsolidationAgent::assertNeverPrompted();
    });

    it('forwards the focus from the queued ask to the job', function () {
        Queue::fake();

        actingAs(createUserWithPermissions(['tag.manage']))
            ->postJson('/api/tags/consolidate', ['strategy' => 'conservative', 'term' => 'سونگون'])
            ->assertStatus(202)
            ->assertJsonPath('data.strategy', 'conservative')
            ->assertJsonPath('data.term', 'سونگون');

        Queue::assertPushed(
            ProposeTagMergesJob::class,
            fn (ProposeTagMergesJob $job): bool => $job->focus?->strategy->value === 'conservative'
                && $job->focus?->term === 'سونگون',
        );
    });
});

describe('ProposeTagMergesJob', function () {
    it('reports how many groups the model proposed', function () {
        Tag::create(['name' => 'پروژه سونگون', 'slug' => 'soongon']);
        Tag::create(['name' => 'سونگون', 'slug' => 'soongon-short']);

        TagConsolidationAgent::fake([['groups' => [
            ['canonical' => 'soongon', 'duplicates' => ['soongon-short'], 'reason' => 'یکی است'],
        ]]]);

        Event::fake([RunProgressed::class]);

        (new ProposeTagMergesJob(User::factory()->create()->getKey(), 'run-1'))
            ->handle(app(TagConsolidator::class));

        Event::assertDispatched(
            RunProgressed::class,
            fn (RunProgressed $event): bool => $event->state === RunState::Finished
                && $event->runId === 'run-1'
                && $event->channel === 'tags'
                && $event->context['groups'] === 1,
        );
    });

    it('reports a missing provider by the stable reason the client already handles', function () {
        Tag::create(['name' => 'بودجه', 'slug' => 'budget']);

        // No provider at all: the runner is the thing that decides a missing
        // registry is a state rather than a crash, so the consolidator is
        // built around a stubbed one rather than resolved from the container.
        Event::fake([RunProgressed::class]);

        $runner = new class(app(AiProviderResolver::class), app(SystemSettingsRepositoryInterface::class)) extends AiAgentRunner
        {
            public function run(string $key, string $prompt, ?string $agentClass = null, ?string $provider = null, ?string $model = null, array $settings = []): AiRun
            {
                throw AiNotConfigured::forAgent($key);
            }
        };

        (new ProposeTagMergesJob(User::factory()->create()->getKey(), 'run-2'))
            ->handle(new TagConsolidator($runner, app(TagService::class)));

        Event::assertDispatched(
            RunProgressed::class,
            fn (RunProgressed $event): bool => $event->state === RunState::Failed
                && $event->context['reason'] === 'not_configured',
        );
    });
});

describe('a vocabulary larger than one call', function () {
    /**
     * Tags whose lines overflow one segment: the name alone carries the cost,
     * so a few dozen long ones make several calls without creating hundreds of
     * rows in every test.
     */
    function seedLongVocabulary(int $count = 140): void
    {
        for ($i = 1; $i <= $count; $i++) {
            Tag::create([
                'name' => 'پروژهٔ زیرساخت منطقهٔ ویژهٔ اقتصادی '.$i.' (فاز توسعه)',
                'slug' => 'long-tag-'.$i,
            ]);
        }
    }

    it('reads every tag across several calls instead of truncating', function () {
        seedLongVocabulary();

        $prompts = [];

        TagConsolidationAgent::fake(function (string $prompt) use (&$prompts): array {
            $prompts[] = $prompt;

            return ['groups' => []];
        });

        (new ProposeTagMergesJob(null, 'run-segments'))
            ->handle(app(TagConsolidator::class));

        $seen = [];

        foreach ($prompts as $prompt) {
            preg_match_all('/\| (long-tag-\d+)/', $prompt, $matches);
            $seen = [...$seen, ...$matches[1]];
        }

        expect(count($prompts))->toBeGreaterThan(1)
            ->and(array_unique($seen))->toHaveCount(140);
    });

    it('reports each call as a step on the run, with no tag names in the event', function () {
        seedLongVocabulary();

        $calls = 0;

        TagConsolidationAgent::fake(function () use (&$calls): array {
            $calls++;

            $slug = 'long-tag-'.$calls;
            $duplicate = 'long-tag-'.($calls + 1);

            return ['groups' => [[
                'canonical' => $slug,
                'duplicates' => [$duplicate],
                'reason' => 'یکی است',
            ]]];
        });

        Event::fake([RunProgressed::class]);

        (new ProposeTagMergesJob(User::factory()->create()->getKey(), 'run-steps'))
            ->handle(app(TagConsolidator::class));

        $steps = collect(Event::dispatched(RunProgressed::class))
            ->map(fn (array $call): RunProgressed => $call[0])
            ->filter(fn (RunProgressed $event): bool => isset($event->context['step']))
            ->map(fn (RunProgressed $event): array => $event->context)
            ->values();

        // Every segment, then the reconcile pass: the last call is the one the
        // segments' separate answers feed into.
        expect($steps->count())->toBeGreaterThan(2)
            ->and($steps->first()['step'])->toBe('segment')
            ->and($steps->last()['step'])->toBe('reconcile');

        // No tag ever rides in the event: a step says which call is running,
        // not what it contains.
        expect(json_encode($steps->all()))->not->toContain('long-tag-');
    });

    it('asks for no reconcile pass when no segment found anything to merge', function () {
        seedLongVocabulary();

        $calls = 0;

        TagConsolidationAgent::fake(function () use (&$calls): array {
            $calls++;

            return ['groups' => []];
        });

        (new ProposeTagMergesJob(null, 'run-quiet'))
            ->handle(app(TagConsolidator::class));

        actingAs(createUserWithPermissions(['tag.manage']))
            ->getJson('/api/tags/consolidate?run_id=run-quiet')
            ->assertOk()
            ->assertJsonPath('data.groups', []);

        // Several segments and nothing found: there is nothing to reconcile.
        expect($calls)->toBeGreaterThan(1);
    });

    it('reconciles canonicals the segments chose separately into one group', function () {
        seedLongVocabulary(140);

        $prompts = [];

        TagConsolidationAgent::fake(function (string $prompt) use (&$prompts): array {
            $prompts[] = $prompt;

            if (str_starts_with(trim($prompt), 'CANONICAL TAGS')) {
                // The reconciler says the two canonicals the segments chose are
                // the same project: `long-tag-2` joins `long-tag-1`, so the
                // group `long-tag-2` heads is dissolved into it.
                return ['groups' => [[
                    'canonical' => 'long-tag-1',
                    'duplicates' => ['long-tag-2'],
                    'reason' => 'همان پروژه',
                ]]];
            }

            // The first segment sees the head of the registry and picks
            // `long-tag-1`; the second owns the canonical the first could not
            // see.
            return ['groups' => count($prompts) === 1
                ? [['canonical' => 'long-tag-1', 'duplicates' => ['long-tag-3'], 'reason' => 'یکی است']]
                : [['canonical' => 'long-tag-2', 'duplicates' => ['long-tag-90'], 'reason' => 'یکی است']]];
        });

        (new ProposeTagMergesJob(null, 'run-reconcile'))
            ->handle(app(TagConsolidator::class));

        expect($prompts)->toHaveCount(3)
            ->and(str_starts_with(trim($prompts[2]), 'CANONICAL TAGS'))->toBeTrue();

        $stored = Cache::get(TagConsolidationController::cacheKey('run-reconcile'));

        expect($stored['groups'])->toHaveCount(1)
            ->and($stored['groups'][0]['canonical'])->toBe('long-tag-1')
            ->and($stored['groups'][0]['duplicates'])->toBe(['long-tag-3', 'long-tag-2', 'long-tag-90']);
    });

    it('never invents a join for a slug the plan does not have', function () {
        seedLongVocabulary(140);

        TagConsolidationAgent::fake(function (string $prompt): array {
            if (str_starts_with(trim($prompt), 'CANONICAL TAGS')) {
                return ['groups' => [[
                    'canonical' => 'long-tag-1',
                    'duplicates' => ['long-tag-999'],
                    'reason' => 'توهم',
                ]]];
            }

            return ['groups' => [[
                'canonical' => 'long-tag-1',
                'duplicates' => ['long-tag-3'],
                'reason' => 'یکی است',
            ]]];
        });

        (new ProposeTagMergesJob(null, 'run-hallucinated'))
            ->handle(app(TagConsolidator::class));

        $stored = Cache::get(TagConsolidationController::cacheKey('run-hallucinated'));

        expect($stored['groups'][0]['duplicates'])->toBe(['long-tag-3']);
    });

    it('moves a group whole when the reconciler folds its canonical elsewhere', function () {
        $consolidator = app(TagConsolidator::class);

        $root = Tag::create(['name' => 'پروژهٔ سونگون', 'slug' => 'soongon']);
        $phase = Tag::create(['name' => 'سونگون (فاز ۱)', 'slug' => 'soongon-phase']);
        $short = Tag::create(['name' => 'سونگون', 'slug' => 'soongon-short']);
        $side = Tag::create(['name' => 'سونگون طلایی', 'slug' => 'soongon-gold']);

        $reconcile = new ReflectionMethod($consolidator, 'reconcile');
        $reconcile->setAccessible(true);

        // A later segment found `soongon-short` and folded the side tag into it;
        // the reconciler then says `soongon`'s whole group belongs under
        // `soongon-short`, so the phase must travel with it rather than be
        // dropped.
        $groups = [
            new TagMergeGroup($root, [$phase], 'یکی است'),
            new TagMergeGroup($short, [$side], 'یکی است'),
        ];

        $joined = $reconcile->invoke($consolidator, $groups, [[
            'canonical' => 'soongon',
            'duplicates' => ['soongon-short'],
            'reason' => 'همان پروژه',
        ]]);

        expect($joined)->toHaveCount(1)
            ->and($joined[0]->canonical->slug)->toBe('soongon')
            ->and(array_map(static fn (Tag $tag): string => $tag->slug, $joined[0]->duplicates))
            ->toBe(['soongon-phase', 'soongon-short', 'soongon-gold']);
    });

    it('stamps the proposal with the vocabulary it was read against', function () {
        Tag::create(['name' => 'بودجه', 'slug' => 'budget']);

        TagConsolidationAgent::fake([['groups' => []]]);

        (new ProposeTagMergesJob(null, 'run-stamp'))
            ->handle(app(TagConsolidator::class));

        expect(Cache::get(TagConsolidationController::cacheKey('run-stamp'))['stamp'])->toBeGreaterThan(0);
    });

    it('drops a group whose tags were deleted before the read', function () {
        Tag::create(['name' => 'بودجه', 'slug' => 'budget']);

        storeProposal('run-stale', [[
            'canonical' => 'gone',
            'duplicates' => ['budget'],
            'reason' => 'x',
        ]]);

        actingAs(createUserWithPermissions(['tag.manage']))
            ->getJson('/api/tags/consolidate?run_id=run-stale')
            ->assertOk()
            ->assertJsonPath('data.groups', []);
    });
});

describe('POST /api/tags/consolidate/accept', function () {
    it('forbids a user without tag.manage', function () {
        actingAs(User::factory()->create())
            ->postJson('/api/tags/consolidate/accept', ['groups' => []])
            ->assertForbidden();
    });

    it('moves attachments to the canonical tag and deletes the duplicates', function () {
        Event::fake([TagMergeAccepted::class]);

        $first = BoardMeeting::factory()->create();
        $second = BoardMeeting::factory()->create();
        $service = app(TagService::class);

        $service->syncTagProposals($first, [
            ['name' => 'پروژه سونگون', 'slug' => 'soongon'],
            ['name' => 'پروژه سونگون (فاز ۱)', 'slug' => 'soongon-phase-1'],
        ]);
        $service->syncTagProposals($second, [
            ['name' => 'پروژه سونگون (فاز ۱)', 'slug' => 'soongon-phase-1'],
        ]);

        $user = createUserWithPermissions(['tag.manage']);

        $response = actingAs($user)->postJson('/api/tags/consolidate/accept', [
            'groups' => [[
                'canonical' => 'soongon',
                'duplicates' => ['soongon-phase-1'],
            ]],
        ])->assertOk();

        expect($response->json('merged'))->toBe(1)
            ->and($response->json('attachments_moved'))->toBe(2)
            ->and(Tag::where('slug', 'soongon-phase-1')->exists())->toBeFalse()
            ->and($first->refresh()->tags->pluck('slug')->all())->toBe(['soongon'])
            ->and($second->refresh()->tags->pluck('slug')->all())->toBe(['soongon']);

        Event::assertDispatched(TagMergeAccepted::class);
    });

    it('folds a duplicate onto an entity that already carries the canonical', function () {
        $meeting = BoardMeeting::factory()->create();
        $service = app(TagService::class);

        $service->syncTagProposals($meeting, [
            ['name' => 'بودجه', 'slug' => 'budget'],
            ['name' => 'بودجه سالانه', 'slug' => 'budget-annual'],
        ]);

        $user = createUserWithPermissions(['tag.manage']);

        actingAs($user)->postJson('/api/tags/consolidate/accept', [
            'groups' => [['canonical' => 'budget', 'duplicates' => ['budget-annual']]],
        ])->assertOk();

        expect($meeting->refresh()->tags->pluck('slug')->all())->toBe(['budget']);
    });

    it('ignores slugs that no longer exist and merges nothing', function () {
        Tag::create(['name' => 'بودجه', 'slug' => 'budget']);

        $user = createUserWithPermissions(['tag.manage']);

        $response = actingAs($user)->postJson('/api/tags/consolidate/accept', [
            'groups' => [
                ['canonical' => 'budget', 'duplicates' => ['ghost']],
                ['canonical' => 'missing', 'duplicates' => ['budget']],
            ],
        ])->assertOk();

        expect($response->json('merged'))->toBe(0)
            ->and(Tag::where('slug', 'budget')->exists())->toBeTrue();
    });

    it('rejects a malformed group', function () {
        $user = createUserWithPermissions(['tag.manage']);

        actingAs($user)->postJson('/api/tags/consolidate/accept', [
            'groups' => [['canonical' => 'budget']],
        ])->assertUnprocessable();
    });
});
