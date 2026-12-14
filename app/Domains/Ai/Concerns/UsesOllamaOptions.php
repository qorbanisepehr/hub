<?php

namespace App\Domains\Ai\Concerns;

use Laravel\Ai\Enums\Lab;

/**
 * The two Ollama knobs every local agent carries, in one place.
 *
 * `prompt()` has no options parameter, so an agent is the only place the SDK
 * exposes `num_ctx` and `keep_alive` to it. Each agent still owns its own
 * numbers - a summary window is not a tag window - but the rule that only
 * Ollama gets them, and the shape they are written in, are shared: a fourth
 * agent should not copy the block a fourth time.
 *
 * Empty for every other provider. These are the vocabulary of one local
 * runtime; a cloud provider given `num_ctx` would either reject it or ignore
 * it, and finding out which during a six-minute run is a poor way to learn it.
 *
 * The using agent must declare `CONTEXT_TOKENS` and `KEEP_ALIVE`.
 */
trait UsesOllamaOptions
{
    /**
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
