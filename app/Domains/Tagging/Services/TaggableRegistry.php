<?php

namespace App\Domains\Tagging\Services;

use App\Contracts\Taggable;

/**
 * Maps a route's taggable slug to the model that carries the tags.
 *
 * Adding a taggable is one registration at the composition root plus that model
 * implementing {@see Taggable} - the same extensibility shape as Ingest's
 * normalizer registry. The permission a retag needs is the model's own answer,
 * deliberately not a second value to keep in sync here.
 */
final class TaggableRegistry
{
    /** @var array<string, class-string<Taggable>> */
    private array $classes = [];

    /** @param class-string<Taggable> $modelClass */
    public function register(string $routeType, string $modelClass): void
    {
        $this->classes[$routeType] = $modelClass;
    }

    /** @return class-string<Taggable>|null */
    public function classFor(string $routeType): ?string
    {
        return $this->classes[$routeType] ?? null;
    }

    /** @return list<string> */
    public function types(): array
    {
        return array_keys($this->classes);
    }
}
