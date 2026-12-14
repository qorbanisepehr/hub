<?php

use App\Domains\Tagging\Models\Tag;
use App\Domains\Tagging\Services\TagService;

/*
 * Both vocabulary-reading agents segment through these helpers now. The one
 * promise worth pinning is that a segment plan never skips a tag: the old
 * truncation bug was a tag silently never being read, and splitting by cost
 * must not reintroduce it.
 */

it('writes a tag exactly as both agents read it', function () {
    $tag = new Tag;
    $tag->name = 'بودجه';
    $tag->slug = 'budget';
    $tag->taggables_count = 12;

    expect(TagService::line($tag))->toBe('12 | بودجه | budget')
        ->and(TagService::cost($tag))->toBe(mb_strlen('12 | بودجه | budget') + 1);
});

it('plans nothing for an empty inventory', function () {
    expect(TagService::spans([]))->toBe([]);
});

it('keeps every tag in exactly one span', function () {
    $priced = array_fill(0, 20, ['tag' => new Tag, 'cost' => 700]);

    $spans = TagService::spans($priced);

    expect(array_sum(array_column($spans, 'count')))->toBe(20);

    $covered = [];

    foreach ($spans as $span) {
        for ($i = $span['index']; $i < $span['index'] + $span['count']; $i++) {
            $covered[] = $i;
        }
    }

    expect($covered)->toBe(range(0, 19));
});

it('fills a span up to the budget but not past it', function () {
    $priced = [
        ['tag' => new Tag, 'cost' => 5999],
        ['tag' => new Tag, 'cost' => 1],
        ['tag' => new Tag, 'cost' => 1],
    ];

    expect(TagService::spans($priced))->toBe([
        ['index' => 0, 'count' => 2],
        ['index' => 2, 'count' => 1],
    ]);
});

it('gives an oversized tag its own span rather than dropping it', function () {
    $priced = [
        ['tag' => new Tag, 'cost' => 1],
        ['tag' => new Tag, 'cost' => 9000],
        ['tag' => new Tag, 'cost' => 1],
    ];

    expect(TagService::spans($priced))->toBe([
        ['index' => 0, 'count' => 1],
        ['index' => 1, 'count' => 1],
        ['index' => 2, 'count' => 1],
    ]);
});
