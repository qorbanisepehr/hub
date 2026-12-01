<?php

namespace App\Domains\Ai\Concerns;

use App\Domains\Ai\Exceptions\AiNotConfigured;
use App\Support\Realtime\RunState;
use Throwable;

/**
 * What an AI failure is, in the client's vocabulary.
 *
 * The queued tag runs (merge proposals, meeting suggestions) answer the
 * same failures with the same sentences, because a person watching a run
 * should not have to learn new words for the same problem on a different
 * screen: a missing provider and a call that took too long get stable
 * reasons the client already handles, and everything else keeps the
 * vendor's own words, the way the connection tester does — they name
 * which of URL, key or model is at fault, and no translation this side
 * can guess better.
 *
 * A shared concern rather than a base class: the jobs carrying it share
 * one behaviour, not one queue identity or one constructor.
 */
trait ExplainsAiFailure
{
    /**
     * @return array{state: string, reason: string, message: string|null}
     */
    protected function failureOf(Throwable $e): array
    {
        if ($e instanceof AiNotConfigured) {
            return ['state' => RunState::Failed->value, 'reason' => 'not_configured', 'message' => __('ai.not_configured')];
        }

        if ($this->timedOut($e)) {
            return ['state' => RunState::Failed->value, 'reason' => 'timed_out', 'message' => __('ai.model_timed_out')];
        }

        return ['state' => RunState::Failed->value, 'reason' => $e->getMessage(), 'message' => null];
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
