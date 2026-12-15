<?php

use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\Tagging\Services\TaggableRegistry;

it('maps a registered route type to its taggable model', function () {
    $registry = new TaggableRegistry;
    $registry->register('board-meeting', BoardMeeting::class);

    expect($registry->classFor('board-meeting'))->toBe(BoardMeeting::class)
        ->and($registry->classFor('spaceship'))->toBeNull()
        ->and($registry->types())->toBe(['board-meeting']);
});

it('replaces a registration rather than listing the type twice', function () {
    $registry = new TaggableRegistry;
    $registry->register('board-meeting', BoardMeeting::class);
    $registry->register('board-meeting', BoardMeeting::class);

    expect($registry->types())->toBe(['board-meeting']);
});
