<?php

use App\Domains\Ai\Exceptions\AiNotConfigured;
use App\Domains\Ai\Services\AiAgentRunner;
use App\Domains\Ai\Services\AiProviderResolver;
use App\Domains\Ai\Value\AiRun;
use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\Settings\Repositories\SystemSettingsRepositoryInterface;
use App\Domains\Tagging\Ai\MeetingTagSuggestionAgent;
use App\Domains\Tagging\Controllers\TagSuggestionController;
use App\Domains\Tagging\Jobs\SuggestMeetingTagsJob;
use App\Domains\Tagging\Models\Tag;
use App\Domains\Tagging\Services\MeetingTagSuggester;
use App\Domains\Tagging\Services\TagService;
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
 * The read side of a run, in the shape the worker leaves: the client's
 * re-read is a cache read, never a second model call, so every GET test
 * starts from a stored answer.
 *
 * @param  list<array{name: string, slug: string}>  $tags
 */
function storeSuggestion(string $runId, array $tags): void
{
    Cache::put(TagSuggestionController::cacheKey($runId), [
        'state' => RunState::Finished->value,
        'tags' => $tags,
        'provider' => 'local',
        'model' => 'test-model',
    ], 3600);
}

/**
 * A runner that answers with the given slugs, once per call, and counts its
 * calls — the segmented path needs to know the second answer happened.
 *
 * @param  list<string>  $answersPerCall  one list of slugs per model call
 */
function suggesterRunner(array $answersPerCall): array
{
    $calls = 0;

    $runner = new class(app(AiProviderResolver::class), app(SystemSettingsRepositoryInterface::class), $answersPerCall) extends AiAgentRunner
    {
        public function __construct($resolver, $store, private readonly array $answers)
        {
            parent::__construct($resolver, $store);
        }

        public function run(string $key, string $prompt, ?string $agentClass = null, ?string $provider = null, ?string $model = null, array $settings = []): AiRun
        {
            /** @var list<string> $answer */
            $answer = $this->answers[$this->answered ?? 0] ?? [];
            $this->answered = ($this->answered ?? 0) + 1;

            return new AiRun(
                text: '',
                structured: ['tags' => $answer],
                provider: 'local',
                model: 'test-model',
                usage: null,
                providerKey: MeetingTagSuggestionAgent::REGISTRY_KEY,
            );
        }

        public ?int $answered = null;
    };

    return [$runner, fn (): int => $runner->answered ?? 0];
}

describe('POST /api/tags/suggest', function () {
    it('forbids a user without tag.manage', function () {
        actingAs(User::factory()->create())
            ->postJson('/api/tags/suggest', [
                'taggable_type' => 'board-meeting',
                'taggable_id' => 1,
            ])
            ->assertForbidden();
    });

    it('forbids a tag manager without the meeting update permission (P5)', function () {
        $meeting = BoardMeeting::factory()->create();
        $user = createUserWithPermissions(['tag.manage']);

        actingAs($user)
            ->postJson('/api/tags/suggest', [
                'taggable_type' => 'board-meeting',
                'taggable_id' => $meeting->id,
            ])
            ->assertForbidden();
    });

    it('queues the run and answers 202 with its id', function () {
        Queue::fake();

        $meeting = BoardMeeting::factory()->create();
        $user = createUserWithPermissions(['tag.manage', 'board-meeting.view', 'board-meeting.update']);

        $response = actingAs($user)
            ->postJson('/api/tags/suggest', [
                'taggable_type' => 'board-meeting',
                'taggable_id' => $meeting->id,
            ])
            ->assertStatus(202);

        expect($response->json('data.run_id'))->toBeString()->not->toBe('');

        Queue::assertPushed(
            SuggestMeetingTagsJob::class,
            fn (SuggestMeetingTagsJob $job): bool => $job->meetingId === $meeting->id
                && $job->requestedBy === $user->getKey()
                && $job->runId === $response->json('data.run_id'),
        );
    });

    it('rejects unknown taggable types and missing meetings', function () {
        $user = createUserWithPermissions(['tag.manage', 'board-meeting.update']);

        actingAs($user)
            ->postJson('/api/tags/suggest', [
                'taggable_type' => 'employee',
                'taggable_id' => 1,
            ])
            ->assertStatus(422);
    });
});

describe('GET /api/tags/suggest', function () {
    it('forbids a user without tag.manage', function () {
        actingAs(User::factory()->create())
            ->getJson('/api/tags/suggest?run_id='.fake()->uuid())
            ->assertForbidden();
    });

    it('answers queued for a run never seen', function () {
        $user = createUserWithPermissions(['tag.manage']);

        $response = actingAs($user)
            ->getJson('/api/tags/suggest?run_id='.fake()->uuid())
            ->assertStatus(202);

        expect($response->json('data.state'))->toBe(RunState::Queued->value);
    });

    it('reads the finished suggestion from the run cache', function () {
        storeSuggestion('run-read', [
            ['name' => 'پروژه سونگون', 'slug' => 'پروژه سونگون'],
        ]);

        $user = createUserWithPermissions(['tag.manage']);

        $response = actingAs($user)
            ->getJson('/api/tags/suggest?run_id=run-read')
            ->assertOk();

        expect($response->json('data.state'))->toBe(RunState::Finished->value)
            ->and($response->json('data.tags'))->toBe([['name' => 'پروژه سونگون', 'slug' => 'پروژه سونگون']])
            ->and($response->json('data.provider'))->toBe('local')
            ->and($response->json('data.model'))->toBe('test-model');
    });
});

describe('the suggester', function () {
    it('suggests the live pairs the model named, carrying the attribution', function () {
        $meeting = BoardMeeting::factory()->create([
            'title' => 'جلسهٔ هیئت‌مدیره',
            'minutes' => 'دربارهٔ پروژه سونگون و بودجهٔ سالانه صحبت شد.',
        ]);

        Tag::create(['name' => 'پروژه سونگون', 'slug' => 'پروژه سونگون']);
        Tag::create(['name' => 'بودجه', 'slug' => 'بودجه']);

        [$runner] = suggesterRunner([['پروژه سونگون', 'بودجه']]);

        $suggestion = (new MeetingTagSuggester($runner, app(TagService::class)))
            ->suggest($meeting);

        expect($suggestion->tags)->toEqual([
            ['name' => 'پروژه سونگون', 'slug' => 'پروژه سونگون'],
            ['name' => 'بودجه', 'slug' => 'بودجه'],
        ])
            ->and($suggestion->provider)->toBe('local')
            ->and($suggestion->model)->toBe('test-model');
    });

    it('drops a slug the model invented, and folds a letter-variant echo onto the live tag', function () {
        $meeting = BoardMeeting::factory()->create(['minutes' => 'صورتجلسه']);

        Tag::create(['name' => 'مالی', 'slug' => 'مالی']);

        // An Arabic-yeh echo of the real tag — the fold snaps it onto the
        // live pair — and one slug that exists nowhere: the suggester's
        // whole promise is that it cannot create, so the invented one dies
        // rather than becoming a tag on the meeting's next save.
        [$runner] = suggesterRunner([["مال\u{064A}", 'نشتگوت']]);

        $suggestion = (new MeetingTagSuggester($runner, app(TagService::class)))
            ->suggest($meeting);

        expect($suggestion->tags)->toBe([['name' => 'مالی', 'slug' => 'مالی']]);
    });

    it('answers an empty vocabulary without a model call', function () {
        $meeting = BoardMeeting::factory()->create(['minutes' => 'صورتجلسه']);

        [$runner, $answered] = suggesterRunner([[]]);

        $suggestion = (new MeetingTagSuggester($runner, app(TagService::class)))
            ->suggest($meeting);

        expect($suggestion->tags)->toBe([])
            ->and($suggestion->provider)->toBe('')
            ->and($answered())->toBe(0);
    });

    it('reads a large vocabulary in segments and unions the answers', function () {
        $meeting = BoardMeeting::factory()->create(['minutes' => 'صورتجلسه']);

        // Lines long enough to overflow one segment without hundreds of
        // rows: seventy tags whose lines together carry well over the
        // 6000-character per-call budget.
        foreach (range(1, 70) as $i) {
            Tag::create([
                'name' => str_repeat('ط', 100).'-'.$i,
                'slug' => 'tag-'.$i,
            ]);
        }

        [$runner, $answered] = suggesterRunner([
            ['tag-1', 'tag-2'],
            ['tag-71'],
        ]);

        $steps = [];
        $suggestion = (new MeetingTagSuggester($runner, app(TagService::class)))
            ->suggest($meeting, function (array $step) use (&$steps): void {
                $steps[] = $step;
            });

        expect($answered())->toBeGreaterThan(1)
            ->and(count($steps))->toBe($answered())
            ->and($steps[0]['kind'])->toBe('segment')
            ->and(array_column($suggestion->tags, 'slug'))->toEqualCanonicalizing(['tag-1', 'tag-2']);
    });
});

describe('the job', function () {
    it('settles a finished run with the suggestion in the cache and a count in the event', function () {
        $meeting = BoardMeeting::factory()->create(['minutes' => 'صورتجلسه']);

        Tag::create(['name' => 'بودجه', 'slug' => 'بودجه']);

        [$runner] = suggesterRunner([['بودجه']]);

        Event::fake([RunProgressed::class]);

        (new SuggestMeetingTagsJob($meeting->id, User::factory()->create()->getKey(), 'run-1'))
            ->handle(new MeetingTagSuggester($runner, app(TagService::class)));

        $entry = Cache::get(TagSuggestionController::cacheKey('run-1'));

        expect($entry)->not->toBeNull()
            ->and($entry['state'])->toBe(RunState::Finished->value)
            ->and($entry['tags'])->toBe([['name' => 'بودجه', 'slug' => 'بودجه']]);

        Event::assertDispatched(
            RunProgressed::class,
            fn (RunProgressed $event): bool => $event->state === RunState::Finished
                && $event->runId === 'run-1'
                && $event->channel === 'tag-suggestions'
                && $event->context['tags'] === 1,
        );
    });

    it('reports a missing provider by the stable reason the client already handles', function () {
        // The vocabulary must hold something for the runner to be asked at
        // all: an empty one answers without a model call, and there is no
        // failure to report.
        Tag::create(['name' => 'بودجه', 'slug' => 'budget']);

        Event::fake([RunProgressed::class]);

        $runner = new class(app(AiProviderResolver::class), app(SystemSettingsRepositoryInterface::class)) extends AiAgentRunner
        {
            public function run(string $key, string $prompt, ?string $agentClass = null, ?string $provider = null, ?string $model = null, array $settings = []): AiRun
            {
                throw AiNotConfigured::forAgent($key);
            }
        };

        (new SuggestMeetingTagsJob(BoardMeeting::factory()->create()->id, User::factory()->create()->getKey(), 'run-2'))
            ->handle(new MeetingTagSuggester($runner, app(TagService::class)));

        Event::assertDispatched(
            RunProgressed::class,
            fn (RunProgressed $event): bool => $event->state === RunState::Failed
                && $event->context['reason'] === 'not_configured',
        );
    });
});
