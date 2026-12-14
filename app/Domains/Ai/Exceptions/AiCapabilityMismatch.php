<?php

namespace App\Domains\Ai\Exceptions;

use App\Domains\Ai\Enums\AiCapability;
use RuntimeException;

/**
 * The model the registry resolved cannot do what the agent needs.
 *
 * A binding is normally checked before it is written. This exception is the
 * runtime backstop for the ways one can still arrive here: an agent that
 * inherits the provider's default model, or a model's capabilities edited
 * after an agent was pointed at it. Caught before the paid call, not after.
 */
class AiCapabilityMismatch extends RuntimeException
{
    /**
     * @param  list<AiCapability>  $required
     */
    public static function forModel(string $key, string $provider, string $model, array $required): self
    {
        return new self(sprintf(
            'Model [%s] on provider [%s] does not carry the capabilities agent [%s] requires: %s.',
            $model,
            $provider,
            $key,
            implode(', ', array_map(
                static fn (AiCapability $capability): string => $capability->value,
                $required,
            )),
        ));
    }
}
