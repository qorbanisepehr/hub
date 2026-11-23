<?php

use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Architecture rule: every route has a name (review B10)
|--------------------------------------------------------------------------
|
| Named routes are the app's addressing contract: payload URL builders
| (documentPayload and friends), client-side helpers and future signed
| links all resolve by name, and an unnamed route is invisible to that
| machinery — the review found 124 of them. The single exemption is
| Laravel's own broadcasting auth endpoint, which Broadcast::routes()
| registers namelessly.
|
*/

it('names every application route', function () {
    $exempt = ['broadcasting/auth'];

    $unnamed = collect(Route::getRoutes()->getRoutes())
        ->reject(fn ($route) => $route->getName() !== null)
        ->map(fn ($route) => $route->uri())
        ->reject(fn (string $uri) => in_array($uri, $exempt, true))
        ->values();

    expect($unnamed)->toBeEmpty();
});

it('names every route uniquely', function () {
    $duplicates = collect(Route::getRoutes()->getRoutes())
        ->filter(fn ($route) => $route->getName() !== null)
        ->map(fn ($route) => $route->getName())
        ->duplicates()
        ->values();

    expect($duplicates)->toBeEmpty();
});

it('registers the named rate limiter buckets used by the routes', function () {
    // The buckets that replaced the numeric throttle:10,1 / throttle:30,1
    // literals — named limits stay tunable from config/rate-limits.php.
    expect(RateLimiter::limiter('candidate-init'))->not->toBeNull()
        ->and(RateLimiter::limiter('document-upload'))->not->toBeNull()
        ->and((array) config('rate-limits.candidate-init'))->toHaveKeys(['limit', 'period'])
        ->and((array) config('rate-limits.document-upload'))->toHaveKeys(['limit', 'period']);
});
