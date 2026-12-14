<?php

namespace App\Contracts\Ai;

use Laravel\Ai\Contracts\Agent;

/**
 * An agent whose run can be handed the record it should reconcile against.
 *
 * A second optional capability beside {@see FieldedAgent} rather than a
 * requirement of it: most agents read a document and say what is in it, and
 * forcing them all to accept a "previous" argument would put a reconciling
 * idea into a contract that has nothing to do with it. An agent that does not
 * speak this is left alone by the runner, exactly as one that does not speak
 * `FieldedAgent` is.
 *
 * The shape of `previous` stays the agent's own business: what a domain stores
 * as a summary is not the Ai domain's vocabulary.
 */
interface ReconcilingAgent extends Agent
{
    /**
     * @param  array<string, mixed>  $previous
     */
    public function withPrevious(array $previous): static;
}
