<?php

use App\Domains\Ai\Concerns\ExplainsAiFailure;
use App\Domains\Ai\Enums\AiCapability;
use App\Domains\Ai\Exceptions\AiCapabilityMismatch;
use App\Domains\Ai\Exceptions\AiNotConfigured;
use App\Support\Realtime\RunState;
use GuzzleHttp\Psr7\Response as PsrResponse;
use Illuminate\Http\Client\Response;
use Laravel\Ai\Exceptions\InvalidApiKeyException;
use Laravel\Ai\Exceptions\ProviderConnectionException;
use Laravel\Ai\Exceptions\RateLimitedException;
use Laravel\Ai\Exceptions\StreamErrorException;

/*
 * The tag screens show `reason` and `message` to a board secretary, so this is
 * the boundary that decides what a failure is allowed to say. A vendor string
 * belongs in the log; it must never become the toast.
 */

final class FailureSpeaker
{
    use ExplainsAiFailure;

    /** @return array{state: string, reason: string, message: string} */
    public function explain(?Throwable $e): array
    {
        return $this->failureOf($e);
    }
}

it('reports a missing provider as not_configured', function () {
    $failure = (new FailureSpeaker)->explain(AiNotConfigured::forAgent('board-meeting.summary'));

    expect($failure['reason'])->toBe('not_configured')
        ->and($failure['state'])->toBe(RunState::Failed->value)
        ->and($failure['message'])->toBe(__('ai.not_configured'));
});

it('reports a timeout as timed_out with the timeout sentence', function () {
    $failure = (new FailureSpeaker)->explain(new RuntimeException('Operation timed out after 900000 milliseconds'));

    expect($failure['reason'])->toBe('timed_out')
        ->and($failure['message'])->toBe(__('ai.model_timed_out'));
});

it('maps each provider failure to its stable reason', function () {
    $speaker = new FailureSpeaker;

    expect($speaker->explain(RateLimitedException::forProvider('openai'))['reason'])->toBe('rate_limited')
        ->and($speaker->explain(ProviderConnectionException::forProvider('openai'))['reason'])->toBe('unavailable')
        ->and($speaker->explain(new StreamErrorException)['reason'])->toBe('stream_failed')
        ->and($speaker->explain(
            new InvalidApiKeyException('openai', new Response(new PsrResponse(401, [], 'bad key'))),
        )['reason'])->toBe('invalid_key')
        ->and($speaker->explain(
            AiCapabilityMismatch::forModel('board-meeting.summary', 'local', 'text-only', [AiCapability::Text]),
        )['reason'])->toBe('unsupported_capability');
});

it('never puts the vendor message on the wire', function () {
    $secret = 'sk-live-123 https://internal.example/v1';

    $failure = (new FailureSpeaker)->explain(new RuntimeException($secret));

    expect($failure['reason'])->toBe('failed')
        ->and($failure['message'])->toBe(__('ai.connection_failed'))
        ->and($failure['message'])->not->toContain('sk-live-123')
        ->and($failure['message'])->not->toContain('internal.example');
});

it('treats a null exception as a plain failure', function () {
    $failure = (new FailureSpeaker)->explain(null);

    expect($failure['reason'])->toBe('failed')
        ->and($failure['message'])->toBe(__('ai.connection_failed'));
});
