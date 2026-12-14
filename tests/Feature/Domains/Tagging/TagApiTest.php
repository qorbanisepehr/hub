<?php

use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\Tagging\Models\Tag;
use App\Domains\Tagging\Services\TagService;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

use function Pest\Laravel\actingAs;

uses(RefreshDatabase::class);

describe('GET /api/tags', function () {
    it('forbids a user without tag.view', function () {
        $user = User::factory()->create();

        actingAs($user)->getJson('/api/tags')->assertForbidden();
    });

    it('lists tags with usage counts, most-used first', function () {
        $a = BoardMeeting::factory()->create();
        $b = BoardMeeting::factory()->create();
        $service = app(TagService::class);

        $service->syncTags($a, ['پروژه سونگون', 'قرارداد']);
        $service->syncTags($b, ['پروژه سونگون']);

        $user = createUserWithPermissions(['tag.view']);
        $response = actingAs($user)->getJson('/api/tags')->assertOk();

        $slugs = collect($response->json('data'))->pluck('slug')->all();

        // The TagService normalizes slugs (trim/lowercase, spaces kept).
        expect($slugs)->toBe(['پروژه سونگون', 'قرارداد'])
            ->and($response->json('meta.total'))->toBe(2)
            ->and($response->json('data.0.usage_count'))->toBeGreaterThanOrEqual(2);
    });

    it('sorts by usage count in the requested direction', function () {
        $a = BoardMeeting::factory()->create();
        $b = BoardMeeting::factory()->create();
        $service = app(TagService::class);

        // syncTags() is full-sync: a later call on the same meeting
        // replaces its tag set instead of adding to it, so the shared tag
        // only counts twice when both meetings carry it at rest — a
        // third "additive" call here would silently detach it instead.
        $service->syncTags($a, ['پروژه سونگون', 'تنخواه']);
        $service->syncTags($b, ['پروژه سونگون']);

        $user = createUserWithPermissions(['tag.view']);

        // Ascending usage count — least-used first (the driver-agnostic
        // orderBy on the withCount alias replaced the PostgreSQL-only
        // orderByRaw, so the direction must survive the swap).
        $asc = actingAs($user)->getJson('/api/tags?sort=taggables_count&order=asc')->assertOk();
        $ascSlugs = collect($asc->json('data'))->pluck('slug')->all();

        expect($ascSlugs)->toBe(['تنخواه', 'پروژه سونگون']);

        $byName = actingAs($user)->getJson('/api/tags?sort=name&order=desc')->assertOk();
        $nameSlugs = collect($byName->json('data'))->pluck('slug')->all();

        expect($nameSlugs)->toBe(['پروژه سونگون', 'تنخواه']);
    });
});

describe('POST /api/tags', function () {
    it('creates a tag with the manage permission', function () {
        $user = createUserWithPermissions(['tag.manage']);

        $response = actingAs($user)
            ->postJson('/api/tags', ['name' => 'تغییرات قراردادی', 'slug' => 'contractual-changes'])
            ->assertCreated();

        expect($response->json('data.slug'))->toBe('contractual-changes')
            ->and(Tag::where('slug', 'contractual-changes')->exists())->toBeTrue();
    });

    it('rejects duplicate slugs', function () {
        Tag::create(['name' => 'موجود', 'slug' => 'existing']);
        $user = createUserWithPermissions(['tag.manage']);

        actingAs($user)
            ->postJson('/api/tags', ['name' => 'جدید', 'slug' => 'existing'])
            ->assertUnprocessable();
    });

    it('rejects duplicate names instead of failing on the database constraint', function () {
        Tag::create(['name' => 'موجود', 'slug' => 'existing']);
        $user = createUserWithPermissions(['tag.manage']);

        actingAs($user)
            ->postJson('/api/tags', ['name' => 'موجود', 'slug' => 'brand-new'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');
    });

    it('forbids a user without tag.manage', function () {
        $user = createUserWithPermissions(['tag.view']);

        actingAs($user)
            ->postJson('/api/tags', ['name' => 'x', 'slug' => 'x'])
            ->assertForbidden();
    });
});

describe('PUT+DELETE /api/tags/{tag}', function () {
    it('renames and re-slugs', function () {
        $tag = Tag::create(['name' => 'قدیم', 'slug' => 'old']);
        $user = createUserWithPermissions(['tag.manage']);

        $response = actingAs($user)
            ->putJson("/api/tags/{$tag->id}", ['name' => 'نو', 'slug' => 'new'])
            ->assertOk();

        expect($response->json('data.name'))->toBe('نو')
            ->and($response->json('data.slug'))->toBe('new');
    });

    it('keeps the slug when the update only sends a name', function () {
        $tag = Tag::create(['name' => 'قدیم', 'slug' => 'keep-me']);
        $user = createUserWithPermissions(['tag.manage']);

        $response = actingAs($user)
            ->putJson("/api/tags/{$tag->id}", ['name' => 'نو'])
            ->assertOk();

        expect($response->json('data.slug'))->toBe('keep-me');
    });

    it('rejects renaming a tag to another existing slug', function () {
        Tag::create(['name' => 'الف', 'slug' => 'taken-slug']);
        $tag = Tag::create(['name' => 'ب', 'slug' => 'free-slug']);
        $user = createUserWithPermissions(['tag.manage']);

        actingAs($user)
            ->putJson("/api/tags/{$tag->id}", ['name' => 'ب', 'slug' => 'taken-slug'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('slug');
    });

    it('rejects an invalid slug on update', function () {
        $tag = Tag::create(['name' => 'نام', 'slug' => 'valid-slug']);
        $user = createUserWithPermissions(['tag.manage']);

        actingAs($user)
            ->putJson("/api/tags/{$tag->id}", ['name' => 'نام', 'slug' => 'bad slug!'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('slug');
    });

    it('allows saving a tag without changing its name', function () {
        $tag = Tag::create(['name' => 'پروژه تغلیظ فاز ۳ میدوک', 'slug' => 'meadow']);
        $user = createUserWithPermissions(['tag.manage']);

        actingAs($user)
            ->putJson("/api/tags/{$tag->id}", ['name' => 'پروژه تغلیظ فاز ۳ میدوک'])
            ->assertOk();
    });

    it('rejects renaming a tag to another existing name', function () {
        Tag::create(['name' => 'موجود', 'slug' => 'existing-name']);
        $tag = Tag::create(['name' => 'دیگری', 'slug' => 'other']);
        $user = createUserWithPermissions(['tag.manage']);

        actingAs($user)
            ->putJson("/api/tags/{$tag->id}", ['name' => 'موجود'])
            ->assertUnprocessable();
    });

    it('deletes a tag and its attachments', function () {
        $meeting = BoardMeeting::factory()->create();
        $tag = Tag::create(['name' => 'حذف', 'slug' => 'delete-me']);
        $meeting->tags()->attach($tag);
        $user = createUserWithPermissions(['tag.manage']);

        actingAs($user)->deleteJson("/api/tags/{$tag->id}")->assertOk();

        expect(Tag::find($tag->id))->toBeNull()
            ->and($meeting->tags()->count())->toBe(0);
    });
});

describe('POST /api/tags/attach', function () {
    it('syncs a meeting tag set through the service', function () {
        $meeting = BoardMeeting::factory()->create();
        $user = createUserWithPermissions(['tag.manage', 'board-meeting.update']);

        $response = actingAs($user)
            ->postJson('/api/tags/attach', [
                'taggable_type' => 'board-meeting',
                'taggable_id' => $meeting->id,
                'slugs' => ['پروژه سونگون', 'خرید'],
            ])
            ->assertOk();

        expect($response->json('tags'))->toHaveCount(2)
            ->and($meeting->tags()->count())->toBe(2);

        actingAs($user)
            ->postJson('/api/tags/attach', [
                'taggable_type' => 'board-meeting',
                'taggable_id' => $meeting->id,
                'slugs' => ['خرید'],
            ])
            ->assertOk();

        expect($meeting->refresh()->tags()->pluck('slug')->all())->toBe(['خرید']);
    });

    it('forbids a tag manager without the meeting update permission (P5)', function () {
        $meeting = BoardMeeting::factory()->create();
        $user = createUserWithPermissions(['tag.manage']);

        actingAs($user)
            ->postJson('/api/tags/attach', [
                'taggable_type' => 'board-meeting',
                'taggable_id' => $meeting->id,
                'slugs' => ['خرید'],
            ])
            ->assertForbidden();

        expect($meeting->tags()->count())->toBe(0);
    });

    it('rejects unknown taggable types', function () {
        $user = createUserWithPermissions(['tag.manage']);

        actingAs($user)
            ->postJson('/api/tags/attach', [
                'taggable_type' => 'spaceship',
                'taggable_id' => 1,
                'slugs' => ['x'],
            ])
            ->assertUnprocessable();
    });
});

describe('tag enrichment (color + description, review د2-A)', function () {
    it('stores and returns color and description on create', function () {
        $user = createUserWithPermissions(['tag.manage']);

        $response = actingAs($user)
            ->postJson('/api/tags', [
                'name' => 'فوری',
                'slug' => 'urgent',
                'color' => '#dc2626',
                'description' => 'موردی که نباید از قلم بیفتد',
            ])
            ->assertCreated();

        expect($response->json('data.color'))->toBe('#dc2626')
            ->and($response->json('data.description'))->toBe('موردی که نباید از قلم بیفتد');

        $tag = Tag::where('slug', 'urgent')->firstOrFail();

        expect($tag->color)->toBe('#dc2626')
            ->and($tag->description)->toBe('موردی که نباید از قلم بیفتد');
    });

    it('accepts uppercase hex and rejects a color that is not strict #RRGGBB', function () {
        $user = createUserWithPermissions(['tag.manage']);

        actingAs($user)
            ->postJson('/api/tags', ['name' => 'آ', 'slug' => 'a', 'color' => '#FFAA00'])
            ->assertCreated();

        actingAs($user)
            ->postJson('/api/tags', ['name' => 'ب', 'slug' => 'b', 'color' => 'red'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('color');

        actingAs($user)
            ->postJson('/api/tags', ['name' => 'ج', 'slug' => 'c', 'color' => '#AA00'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('color');
    });

    it('updates color and description, and clears them when the PUT omits them', function () {
        $tag = Tag::create([
            'name' => 'فوری',
            'slug' => 'urgent',
            'color' => '#dc2626',
            'description' => 'توضیح قدیمی',
        ]);
        $user = createUserWithPermissions(['tag.manage']);

        $response = actingAs($user)
            ->putJson("/api/tags/{$tag->id}", [
                'name' => 'فوری',
                'slug' => 'urgent',
                'color' => '#2563eb',
                'description' => 'اولویت بالا',
            ])
            ->assertOk();

        expect($response->json('data.color'))->toBe('#2563eb')
            ->and($response->json('data.description'))->toBe('اولویت بالا');

        // The PUT is a full re-statement: omitting the presentation keys
        // clears them, the same replace semantics `name` already has.
        actingAs($user)
            ->putJson("/api/tags/{$tag->id}", ['name' => 'فوری', 'slug' => 'urgent'])
            ->assertOk();

        expect($tag->refresh()->color)->toBeNull()
            ->and($tag->description)->toBeNull();
    });

    it('carries the color through the list, the options and a meeting payload', function () {
        $service = app(TagService::class);
        $meeting = BoardMeeting::factory()->create();

        $service->syncTags($meeting, ['فوری']);
        Tag::where('slug', 'فوری')->update(['color' => '#dc2626', 'description' => 'توضیح']);

        $viewer = createUserWithPermissions(['tag.view']);
        $manager = createUserWithPermissions(['tag.manage', 'board-meeting.view', 'board-meeting.update']);

        $list = actingAs($viewer)->getJson('/api/tags')->assertOk();
        $options = actingAs($viewer)->getJson('/api/tags/options')->assertOk();

        $listTag = collect($list->json('data'))->firstWhere('slug', 'فوری');
        $optionsTag = collect($options->json('data'))->firstWhere('slug', 'فوری');

        expect($listTag['color'])->toBe('#dc2626')
            ->and($optionsTag['color'])->toBe('#dc2626')
            ->and($optionsTag['description'])->toBe('توضیح');

        $meetingPayload = actingAs($manager)
            ->getJson("/api/board-meetings/{$meeting->id}")
            ->assertOk();

        $meetingTag = collect($meetingPayload->json('data.tags'))->firstWhere('slug', 'فوری');

        expect($meetingTag['color'])->toBe('#dc2626');
    });
});

describe('GET /api/tags/near (duplicate prevention, T10 round 1)', function () {
    it('forbids a user without tag.view', function () {
        $user = User::factory()->create();

        actingAs($user)
            ->getJson('/api/tags/near?'.http_build_query(['name' => 'بودجه']))
            ->assertForbidden();
    });

    it('answers the near-misses of a candidate name, ranked', function () {
        $a = BoardMeeting::factory()->create();
        $b = BoardMeeting::factory()->create();
        $service = app(TagService::class);

        $service->syncTags($a, ['پروژه سونگون']);
        $service->syncTags($b, ['پروژه سونگون', 'قرارداد']);
        Tag::create(['name' => 'سونگون', 'slug' => 'سونگون']);

        $user = createUserWithPermissions(['tag.view']);

        // The exact tag first, carrying the usage count that decides
        // "the tag you mean is this one", and its bare-word variant after.
        $same = actingAs($user)
            ->getJson('/api/tags/near?'.http_build_query(['name' => 'پروژه سونگون']))
            ->assertOk();

        $sameFirst = $same->json('data.0');

        expect($sameFirst['id'])->toBe(Tag::where('slug', 'پروژه سونگون')->value('id'))
            ->and($sameFirst['slug'])->toBe('پروژه سونگون')
            ->and($sameFirst['relation'])->toBe('same')
            ->and($sameFirst['usage_count'])->toBe(2)
            ->and($same->json('data.1.relation'))->toBe('variant')
            ->and($same->json('data.1.slug'))->toBe('سونگون');

        // A qualifier the hub never carried: the qualified name still
        // near-misses its base tag, and the most-used base leads.
        $variant = actingAs($user)
            ->getJson('/api/tags/near?'.http_build_query(['name' => 'پروژه سونگون فاز ۲']))
            ->assertOk();

        expect($variant->json('data.0.relation'))->toBe('variant')
            ->and($variant->json('data.0.slug'))->toBe('پروژه سونگون');
    });

    it('stays silent for a name that shares a word but not a subject', function () {
        $service = app(TagService::class);
        $meeting = BoardMeeting::factory()->create();

        $service->syncTags($meeting, ['شرکت سونگون']);

        $user = createUserWithPermissions(['tag.view']);

        $response = actingAs($user)
            ->getJson('/api/tags/near?'.http_build_query(['name' => 'پروژه سونگون']))
            ->assertOk();

        expect($response->json('data'))->toBe([]);
    });

    it('requires a name and caps the limit', function () {
        $user = createUserWithPermissions(['tag.view']);

        actingAs($user)->getJson('/api/tags/near')->assertStatus(422);
        actingAs($user)->getJson('/api/tags/near?'.http_build_query(['name' => 'x', 'limit' => 11]))->assertStatus(422);
        actingAs($user)->getJson('/api/tags/near?'.http_build_query(['name' => 'x', 'limit' => 3]))->assertOk();
    });
});
