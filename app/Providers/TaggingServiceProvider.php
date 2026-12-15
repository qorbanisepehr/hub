<?php

namespace App\Providers;

use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\Tagging\Services\TaggableRegistry;
use Illuminate\Support\ServiceProvider;

/**
 * Registers the entities the tag vocabulary can be attached to.
 *
 * Same split as notifications: the tagged domain supplies its own declaration
 * (its model implements `Taggable` and states the permission a retag needs),
 * while Tagging supplies the mechanism - registry, vocabulary, attach flow.
 */
final class TaggingServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(TaggableRegistry::class);
    }

    public function boot(): void
    {
        $this->app->make(TaggableRegistry::class)
            ->register('board-meeting', BoardMeeting::class);
    }
}
