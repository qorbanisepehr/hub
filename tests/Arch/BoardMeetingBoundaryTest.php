<?php

/*
 * The board meeting registry is a leaf: it knows what a meeting is, and
 * nothing about where meetings come from. The import direction is
 * Ingest → BoardMeeting — the whole Farzin integration lives in the
 * Ingest domain now (B14) — so a snapshot in and a write out is the
 * whole contract. The old design inverted this — the domain imported the
 * gateway and read the ingest table's JSONB — which is what these rules
 * now make impossible.
 */

arch('board meeting domain never depends on ingest, the integrations, or the external contracts')
    ->expect('App\Domains\BoardMeeting')
    ->not->toUse([
        'App\Integrations',
        'App\Domains\Ingest',
        'App\Contracts\External',
        'App\Domains\Reporting',
    ]);

arch('board meeting domain never names a source')
    ->expect('App\Domains\BoardMeeting')
    ->not->toUse('App\Domains\Ingest\Contracts\FarzinGateway');

arch('the Farzin source port never borrows types from a business domain')
    // The port lives inside the Ingest domain now, so the blanket `not
    // App\Domains` ban is impossible — the rule keeps its original teeth:
    // the gateway speaks raw rows and nothing a consuming domain owns.
    ->expect('App\Domains\Ingest\Contracts\FarzinGateway')
    ->not->toUse([
        'App\Domains\BoardMeeting',
        'App\Domains\Employee',
        'App\Domains\Document',
        'App\Domains\Questionnaire',
        'App\Domains\Cv',
        'App\Domains\Reporting',
    ]);

/*
 * `App\Contracts\Ai` is the one thing a business domain's agent and the Ai
 * domain's runner both speak, so it has to stay ownerless. The moment it
 * imports a business domain it becomes a back door for the dependency
 * AiBoundaryTest forbids, and the whole point of D28 was that the runner can
 * run an agent whose owner it does not know.
 */
arch('the ai contracts never depend on a domain that implements them')
    ->expect('App\Contracts\Ai')
    ->not->toUse('App\Domains');
