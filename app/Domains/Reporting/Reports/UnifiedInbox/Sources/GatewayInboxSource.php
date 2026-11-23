<?php

namespace App\Domains\Reporting\Reports\UnifiedInbox\Sources;

use App\Contracts\External\InboxGateway;
use App\Domains\Reporting\Reports\UnifiedInbox\InboxSourceResult;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Debug\ExceptionHandler;
use Throwable;

/**
 * The one InboxSource implementation: wraps any InboxGateway adapter into
 * a named source, translating integration errors into an `unavailable`
 * source result (V2 §37) — raw external errors never escape the source
 * boundary, and one failed system never fails the whole report (V2 §36).
 */
final class GatewayInboxSource implements InboxSource
{
    public function __construct(
        private readonly string $key,
        private readonly string $label,
        private readonly InboxGateway $gateway,
    ) {}

    public function key(): string
    {
        return $this->key;
    }

    public function label(): string
    {
        return $this->label;
    }

    public function fetch(?CarbonImmutable $from, ?CarbonImmutable $to): InboxSourceResult
    {
        try {
            return InboxSourceResult::success(
                $this->key,
                $this->gateway->inbox($from, $to),
            );
        } catch (Throwable $e) {
            // The boundary intentionally keeps one dead system from failing
            // the whole report — but the cause still reaches the handler, so
            // a programming error stays distinguishable from an external
            // service outage in the logs. The report kernel is also exercised
            // app-less (its unit tests never boot Laravel), where no handler
            // is bound and report() would itself throw — the guard keeps the
            // containment the boundary exists for instead of becoming the
            // crash.
            $this->reportIfHandlerIsBound($e);

            return InboxSourceResult::unavailable($this->key);
        }
    }

    private function reportIfHandlerIsBound(Throwable $e): void
    {
        if (app()->bound(ExceptionHandler::class)) {
            report($e);
        }
    }
}
