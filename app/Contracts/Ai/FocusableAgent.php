<?php

namespace App\Contracts\Ai;

use Laravel\Ai\Contracts\Agent;

/**
 * An agent whose rule for one run can be narrowed by the caller.
 *
 * A third optional capability, for the same reason as {@see ReconcilingAgent}:
 * most agents are told everything they need by the prompt itself, and only one
 * whose *rule* changes per run needs a channel to say so. The runner passes the
 * stored setting through untouched; what a `strategy` value means is the
 * owning domain's business, and an agent that does not speak this is left
 * alone.
 */
interface FocusableAgent extends Agent
{
    public function withFocus(mixed $strategy, ?string $term = null): static;
}
