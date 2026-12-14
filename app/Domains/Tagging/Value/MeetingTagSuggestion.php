<?php

namespace App\Domains\Tagging\Value;

/**
 * What one suggestion run produced: live tag pairs, and the attribution the
 * hub records beside every model answer (§6.3).
 *
 * Pairs rather than bare slugs because the person reading the suggestion
 * reads names — a slug is a key, not a label — and because the pairs are the
 * exact objects {@see \App\Domains\Tagging\Services\TagService::canonicalize()}
 * snapped onto the vocabulary, so what the run answered and what the accept
 * path would write can never disagree.
 */
final readonly class MeetingTagSuggestion
{
    /**
     * @param  list<array{name: string, slug: string}>  $tags
     */
    public function __construct(
        public array $tags,
        public string $provider,
        public ?string $model,
    ) {}
}
