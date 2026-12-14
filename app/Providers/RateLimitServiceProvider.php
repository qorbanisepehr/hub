<?php

namespace App\Providers;

use Closure;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class RateLimitServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        RateLimiter::for('auth-login', function (Request $request) {
            $config = config('rate-limits.auth-login');

            return Limit::perSecond($config['limit'], $config['period'])
                ->by($request->input('identifier', '').'|'.$request->ip())
                ->response($this->tooManyAttemptsResponse());
        });

        RateLimiter::for('auth-verify-otp', function (Request $request) {
            $config = config('rate-limits.auth-verify-otp');

            return Limit::perSecond($config['limit'], $config['period'])
                ->by($request->input('identifier', '').'|'.$request->ip())
                ->response($this->tooManyAttemptsResponse());
        });

        RateLimiter::for('questionnaire-otp-send', function (Request $request) {
            $config = config('rate-limits.questionnaire-otp-send');

            return Limit::perSecond($config['limit'], $config['period'])
                ->by($request->route('uuid', '').'|send|'.$request->ip())
                ->response($this->tooManyAttemptsResponse());
        });

        RateLimiter::for('questionnaire-otp-verify', function (Request $request) {
            $config = config('rate-limits.questionnaire-otp-verify');

            return Limit::perSecond($config['limit'], $config['period'])
                ->by($request->route('uuid', '').'|verify|'.$request->ip())
                ->response($this->tooManyAttemptsResponse());
        });

        /*
         | Every route that spends money on a model, on one bucket: a provider
         | test, a consolidation proposal, one meeting's summary, and a bulk
         | dispatch. Separate buckets would let a user burn a minute's worth on
         | each in turn, which defeats the point of having a limit at all.
         |
         | Per user rather than per IP: the caller is authenticated, and an
         | office behind one NAT address would otherwise share one allowance.
         */
        RateLimiter::for('ai-spend', function (Request $request) {
            $config = config('rate-limits.ai-spend');

            return Limit::perSecond($config['limit'], $config['period'])
                ->by('user:'.($request->user()?->getKey() ?? $request->ip()))
                ->response($this->tooManyAttemptsResponse());
        });

        /*
         | Reads of the model registry. Separate from the spend bucket because
         | they cost nothing at the gateway: the summary dialogs read this list
         | every time they mount, and sharing a bucket would make opening a
         | dialog spend a paid request's allowance.
         */
        RateLimiter::for('ai-read', function (Request $request) {
            $config = config('rate-limits.ai-read');

            return Limit::perSecond($config['limit'], $config['period'])
                ->by('user:'.($request->user()?->getKey() ?? $request->ip()))
                ->response($this->tooManyAttemptsResponse());
        });

        /*
         | The public init endpoint of the candidate flows (questionnaire +
         | cv). Per IP: the caller is anonymous, and init both writes a
         | pending record and dispatches an OTP, so this is the expensive
         | unauthenticated write in the system.
         */
        RateLimiter::for('candidate-init', function (Request $request) {
            $config = config('rate-limits.candidate-init');

            return Limit::perSecond($config['limit'], $config['period'])
                ->by('ip:'.$request->ip())
                ->response($this->tooManyAttemptsResponse());
        });

        /*
         | Every route that writes document bytes (candidate document stores,
         | employee store/replace). Per user when authenticated, per IP for
         | grant-token candidates. The per-entity max-files cap is enforced
         | separately inside DocumentService::upload()'s transaction.
         */
        RateLimiter::for('document-upload', function (Request $request) {
            $config = config('rate-limits.document-upload');

            return Limit::perSecond($config['limit'], $config['period'])
                ->by('user:'.($request->user()?->getKey() ?? $request->ip()))
                ->response($this->tooManyAttemptsResponse());
        });
    }

    /**
     * Build the localized 429 response for route-level rate limiters.
     *
     * Includes `retry_after` (seconds) in the body in addition to the
     * `Retry-After` header so both the frontend hook and external clients
     * can start the cooldown countdown.
     */
    private function tooManyAttemptsResponse(): Closure
    {
        return function (Request $request, array $headers) {
            return response()->json([
                'message' => __('messages.too_many_attempts'),
                'retry_after' => (int) ($headers['Retry-After'] ?? 0),
            ], 429, $headers);
        };
    }
}
