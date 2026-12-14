<?php

namespace App\Domains\Ai\Concerns;

use App\Domains\Ai\Exceptions\AiCapabilityMismatch;
use App\Domains\Ai\Exceptions\AiNotConfigured;
use App\Support\Realtime\RunState;
use Laravel\Ai\Exceptions\InsufficientCreditsException;
use Laravel\Ai\Exceptions\InvalidApiKeyException;
use Laravel\Ai\Exceptions\ProviderConnectionException;
use Laravel\Ai\Exceptions\ProviderOverloadedException;
use Laravel\Ai\Exceptions\RateLimitedException;
use Laravel\Ai\Exceptions\StreamErrorException;
use Throwable;

/**
 * What an AI failure is, in the client's vocabulary.
 *
 * The queued tag runs (merge proposals, meeting suggestions) broadcast their
 * failure to a person's screen, so the reason has to be a stable code the
 * client can translate and the message has to be a sentence written for a
 * person - never the vendor's own words. A provider error can carry a URL, a
 * model name or a hint about the key, and those belong in the server's log,
 * not in a toast.
 *
 * The connection tester is the deliberate exception: it is for an
 * administrator diagnosing a credential, and naming which of URL, key or
 * model is at fault is the whole point of that screen.
 *
 * A shared concern rather than a base class: the jobs carrying it share
 * one behaviour, not one queue identity or one constructor.
 */
trait ExplainsAiFailure
{
    /**
     * @return array{state: string, reason: string, message: string}
     */
    protected function failureOf(?Throwable $e): array
    {
        $reason = $this->reasonOf($e);

        return [
            'state' => RunState::Failed->value,
            'reason' => $reason,
            'message' => match ($reason) {
                'failed' => __('ai.connection_failed'),
                'timed_out' => __('ai.model_timed_out'),
                default => __('ai.'.$reason),
            },
        ];
    }

    private function reasonOf(?Throwable $e): string
    {
        if ($e === null) {
            return 'failed';
        }

        if ($e instanceof AiNotConfigured) {
            return 'not_configured';
        }

        if ($this->timedOut($e)) {
            return 'timed_out';
        }

        return match (true) {
            $e instanceof AiCapabilityMismatch => 'unsupported_capability',
            $e instanceof RateLimitedException => 'rate_limited',
            $e instanceof InvalidApiKeyException => 'invalid_key',
            $e instanceof ProviderOverloadedException,
            $e instanceof ProviderConnectionException,
            $e instanceof InsufficientCreditsException => 'unavailable',
            $e instanceof StreamErrorException => 'stream_failed',
            default => 'failed',
        };
    }

    /**
     * A cURL timeout is a `ConnectException`, which the runner does not
     * translate: the client already says "the provider could not be
     * reached", which is the wrong sentence for "it was reachable and
     * took too long".
     */
    protected function timedOut(Throwable $e): bool
    {
        return str_contains($e->getMessage(), 'timed out') || $e->getCode() === 28;
    }
}
