<?php

namespace App\Domains\Tagging\Controllers;

use App\Contracts\Authorization;
use App\Domains\Tagging\Enums\TaggableType;
use App\Domains\Tagging\Events\TagCreated;
use App\Domains\Tagging\Events\TagDeleted;
use App\Domains\Tagging\Events\TagUpdated;
use App\Domains\Tagging\Models\Tag;
use App\Domains\Tagging\Requests\TagRequest;
use App\Domains\Tagging\Resources\TagResource;
use App\Domains\Tagging\Services\TagService;
use App\Support\ListQuery;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Tag management (Phase 4, K3 = general service). CRUD is `tag.manage`;
 * the list is `tag.view` so filter bars everywhere can read tag options.
 * Deleting a tag cascades its pivot rows (FK on the taggables migration).
 */
class TagController
{
    private const SEARCHABLE = ['name', 'slug'];

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Tag::query()->withCount('taggables');

        ListQuery::search($query, ListQuery::filter($request), self::SEARCHABLE);

        $sort = ListQuery::sort($request, ['name', 'taggables_count'], 'taggables_count');
        // orderBy() quotes the alias per the active driver's grammar, so the
        // withCount() alias sorts on PostgreSQL, MySQL and SQLite alike — the
        // previous orderByRaw hard-coded PostgreSQL's double-quoted identifier.
        $query->orderBy($sort, ListQuery::order($request, $sort === 'name' ? 'asc' : 'desc'));

        $tags = $query->paginate(ListQuery::perPage($request, 50, 200));

        return TagResource::collection($tags);
    }

    /** Options shape for filter bars / pickers (no pagination). */
    public function options(Request $request): AnonymousResourceCollection
    {
        $query = Tag::query()->orderBy('name');

        if (ListQuery::filter($request) !== null) {
            ListQuery::search($query, ListQuery::filter($request), self::SEARCHABLE);
        }

        return TagResource::collection(
            $query->limit(ListQuery::perPage($request, 100, 500))->get()
        );
    }

    /**
     * The tags a name somebody is about to give a tag would collide with or
     * near-miss (T10 / دور ۱ — duplicate prevention at the point of entry).
     *
     * Read-only and `tag.view`, like `options`: its audience is the inline
     * create field and the editor dialog, and a person tagging a meeting
     * does not hold `tag.manage`. The person writing the tag still decides —
     * this only says what the hub already carries.
     */
    public function near(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:10'],
        ]);

        $matches = app(TagService::class)->near(
            $validated['name'],
            (int) ($validated['limit'] ?? 5),
        );

        return response()->json([
            'data' => array_map(static fn (array $match): array => [
                'id' => $match['tag']->id,
                'name' => $match['tag']->name,
                'slug' => $match['tag']->slug,
                'color' => $match['tag']->color,
                'usage_count' => (int) $match['tag']->taggables_count,
                'relation' => $match['relation'],
            ], $matches),
        ]);
    }

    public function store(TagRequest $request): TagResource
    {
        $tag = Tag::create([
            'name' => $request->string('name')->toString(),
            'slug' => $request->string('slug')->toString(),
            'color' => $request->filled('color') ? $request->string('color')->toString() : null,
            'description' => $request->filled('description') ? $request->string('description')->toString() : null,
        ]);

        event(new TagCreated($tag));

        return new TagResource($tag);
    }

    public function update(TagRequest $request, Tag $tag): TagResource
    {
        $old = $tag->only(['name', 'slug']);

        $attributes = ['name' => $request->string('name')->toString()];

        if ($request->filled('slug')) {
            $attributes['slug'] = $request->string('slug')->toString();
        }

        // Presentation keys (F10 / د2-A): the PUT is a full re-statement, so
        // an omitted color or description clears it — the replace semantics
        // `name` already has. They ride the same TagUpdated event without
        // joining its vocabulary payload: they change how a tag looks, not
        // what the vocabulary means.
        $attributes['color'] = $request->filled('color') ? $request->string('color')->toString() : null;
        $attributes['description'] = $request->filled('description') ? $request->string('description')->toString() : null;

        $tag->update($attributes);

        event(new TagUpdated($tag, $old, $tag->only(['name', 'slug'])));

        return new TagResource($tag->refresh());
    }

    public function destroy(Tag $tag): JsonResponse
    {
        $tag->delete();

        // Audited writes fire their event only after the write committed —
        // the same discipline every other flow here follows; an event for a
        // delete that never happened is a false audit record.
        event(new TagDeleted($tag));

        return response()->json(['message' => __('messages.deleted_successfully')]);
    }

    /**
     * Attach/detach tags on an entity (sync semantics via TagService).
     * Gated twice: `tag.manage` (route middleware) plus the taggable's own
     * update permission — retagging is a write on the tagged entity (P5).
     */
    public function attach(Authorization $authorization, Request $request): JsonResponse
    {
        $validated = $request->validate([
            'taggable_type' => ['required', 'string', 'in:board-meeting'],
            'taggable_id' => ['required', 'integer', 'min:1'],
            'slugs' => ['required', 'array'],
            'slugs.*' => ['required', 'string', 'max:100'],
        ]);

        $model = $this->resolveTaggable($validated['taggable_type'], (int) $validated['taggable_id']);

        if (($permission = TaggableType::updatePermissionFor($validated['taggable_type'])) !== null) {
            $actor = $request->user();

            if ($actor === null) {
                abort(401);
            }

            $authorization->authorize($actor, $permission, $model);
        }

        app(TagService::class)->syncTags($model, $validated['slugs']);

        return response()->json([
            'tags' => $model->tags->map(fn (Tag $t) => ['slug' => $t->slug, 'name' => $t->name, 'color' => $t->color])->all(),
        ]);
    }

    private function resolveTaggable(string $routeType, int $id): Model
    {
        $class = TaggableType::classFor($routeType)
            ?? throw new \InvalidArgumentException("Unknown taggable type [$routeType].");

        return $class::query()->findOrFail($id);
    }
}
