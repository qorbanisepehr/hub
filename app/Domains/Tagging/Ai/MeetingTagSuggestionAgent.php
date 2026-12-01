<?php

namespace App\Domains\Tagging\Ai;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\JsonSchema\Types\Type;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\HasProviderOptions;
use Laravel\Ai\Contracts\HasStructuredOutput;
use Laravel\Ai\Enums\Lab;
use Laravel\Ai\Promptable;

/**
 * Reads one board meeting against the hub's tag vocabulary and names the
 * tags the meeting is genuinely about (T10 / دور ۳).
 *
 * The inverse of {@see TagConsolidationAgent}, which is handed the registry
 * and returns changes to it: this one is handed a meeting and returns a
 * subset of the registry — existing slugs only, never new ones. The model
 * proposes; the person applying them to the meeting decides, the same way
 * the summary's tag decision always has.
 *
 * No `#[Model]` here either (D28): the binding comes from the registry row,
 * so swapping models for this capability is a click in Settings.
 */
final class MeetingTagSuggestionAgent implements Agent, HasProviderOptions, HasStructuredOutput
{
    use Promptable;

    /** This agent's stable registry identity (D28). */
    public const REGISTRY_KEY = 'tagging.suggest';

    /**
     * The context window this prompt is sent with, in tokens.
     *
     * A segment of the vocabulary plus the meeting's minutes fits well under
     * the consolidation window; the same power of two is kept so both
     * vocabulary-reading agents behave alike on the same runtime.
     */
    public const CONTEXT_TOKENS = 16384;

    /** How long the model stays loaded after a run, when the provider is local. */
    public const KEEP_ALIVE = '10m';

    public function instructions(): string
    {
        return implode("\n", [
            'You are the hub\'s tag librarian, reading one board meeting.',
            'You are given a meeting\'s title and minutes, and part of the hub\'s tag vocabulary, one tag per line as `count | name | slug`, most-used first. A large vocabulary is read in segments, so the list may be one segment of it rather than the whole.',
            'Return the `slug` of every tag in that list the meeting is genuinely about — the subject it discusses, the project it advances, the decision it takes.',
            'Copy every slug exactly as it appears in the vocabulary; never invent one, and never rename one.',
            'Do not stretch: a tag that merely shares a topic with the meeting is not about the meeting, and a wrong tag on a record is worse than a missing one.',
            'Return an empty list when no tag in the segment fits. That is a normal answer; do not invent a tag to fill it.',
            'At most eight tags: a record carrying more than the meeting is genuinely about is noise, not coverage.',
        ]);
    }

    /**
     * One `tags` list. `required()` for the reason the consolidator's schema
     * spells out: the SDK's object schema forbids extra keys but says nothing
     * about missing ones, so an empty answer has to be legible as "no tags
     * fit" rather than "the model never said".
     *
     * @return array<string, Type>
     */
    public function schema(JsonSchema $schema): array
    {
        return [
            'tags' => $schema->array()->items($schema->string())->required()
                ->description('slugs of the vocabulary tags this meeting is about, copied exactly from the list shown'),
        ];
    }

    /**
     * {@inheritDoc}
     *
     * The same two Ollama knobs the other local-model agents carry, and the
     * same reason: `prompt()` has no options parameter, so an agent is the
     * only place they can live. Empty for every other provider.
     *
     * @return array<string, mixed>
     */
    public function providerOptions(Lab|string $provider): array
    {
        $driver = $provider instanceof Lab ? $provider : Lab::tryFrom($provider);

        if ($driver !== Lab::Ollama) {
            return [];
        }

        return [
            'num_ctx' => self::CONTEXT_TOKENS,
            'keep_alive' => self::KEEP_ALIVE,
        ];
    }
}
