<?php

use App\Domains\Ingest\Contracts\Normalizer;
use App\Domains\Ingest\IngestRegistry;
use RuntimeException;

/*
 * Direct tests for the IngestRegistry (review B14): until now the
 * registry was only exercised on the far side of the BoardMeeting sync
 * pipeline, so a registration or resolution bug could only be diagnosed
 * through meeting rows. The registry is a plain object — no container,
 * no database — so these are unit tests.
 */

function ingestStubNormalizer(string $entityType): Normalizer
{
    return new class($entityType) implements Normalizer
    {
        public function __construct(private readonly string $entityType) {}

        public function entityType(): string
        {
            return $this->entityType;
        }

        public function normalize(array $payload): array
        {
            return ['title' => null, 'date' => null, 'pdate' => null, 'data' => []];
        }
    };
}

it('registers and resolves a normalizer by source and source table', function () {
    $registry = new IngestRegistry;
    $normalizer = ingestStubNormalizer('letter');

    $registry->register('farzin', 'Entity_A4letter', $normalizer);

    expect($registry->has('farzin', 'Entity_A4letter'))->toBeTrue()
        ->and($registry->get('farzin', 'Entity_A4letter'))->toBe($normalizer);
});

it('answers false for a pair nothing was registered for', function () {
    $registry = new IngestRegistry;
    $registry->register('farzin', 'Entity_A4letter', ingestStubNormalizer('letter'));

    // Both halves of the key must match: a registered table under an
    // unknown source, and a known source with an unknown table.
    expect($registry->has('farzin', 'Entity_heyatModire'))->toBeFalse()
        ->and($registry->has('other', 'Entity_A4letter'))->toBeFalse();
});

it('throws naming the missing pair when nothing is registered', function () {
    $registry = new IngestRegistry;

    $registry->get('farzin', 'missing_table');
})->throws(RuntimeException::class, 'No ingest normalizer registered for [farzin:missing_table].');

it('keeps source and table in one namespace: the same table under two sources', function () {
    $registry = new IngestRegistry;

    $letter = ingestStubNormalizer('letter');
    $other = ingestStubNormalizer('other-letter');

    $registry->register('farzin', 'Entity_A4letter', $letter);
    $registry->register('other', 'Entity_A4letter', $other);

    expect($registry->get('farzin', 'Entity_A4letter'))->toBe($letter)
        ->and($registry->get('other', 'Entity_A4letter'))->toBe($other);
});

it('replaces the earlier normalizer when a pair is registered twice', function () {
    $registry = new IngestRegistry;

    $first = ingestStubNormalizer('letter');
    $second = ingestStubNormalizer('letter-v2');

    $registry->register('farzin', 'Entity_A4letter', $first);
    $registry->register('farzin', 'Entity_A4letter', $second);

    // Last registration wins: a provider re-registering during the same
    // process must not leave a stale normalizer resolvable.
    expect($registry->get('farzin', 'Entity_A4letter'))->toBe($second);
});
