<?php

use App\Domains\Ingest\Contracts\Normalizer;
use App\Domains\Ingest\IngestRegistry;
use App\Domains\Ingest\Jobs\SyncIngestRecordsJob;
use App\Domains\Ingest\Models\IntegrationRecord;
use Illuminate\Support\Facades\Log;
use RuntimeException;

/*
 * Direct tests for SyncIngestRecordsJob (review B14). The job is the
 * ingest domain's one write seam — normalize a source row and upsert the
 * generic record — but until now it was only reachable through the
 * BoardMeeting sync pipeline, so its contract was tested through three
 * other classes. These tests speak to the job itself.
 */

/**
 * A mappable normalizer: passes title/date/pdate through and keeps one
 * data key, so the assertions can pin exactly what the job stored.
 */
function ingestPassThroughNormalizer(): Normalizer
{
    return new class implements Normalizer
    {
        public function entityType(): string
        {
            return 'letter';
        }

        public function normalize(array $payload): array
        {
            return [
                'title' => $payload['title'] ?? null,
                'date' => $payload['date'] ?? null,
                'pdate' => $payload['pdate'] ?? null,
                'data' => ['text' => $payload['text'] ?? null],
            ];
        }
    };
}

/** A normalizer that rejects everything: stands in for a source glitch. */
function ingestThrowingNormalizer(): Normalizer
{
    return new class implements Normalizer
    {
        public function entityType(): string
        {
            return 'broken';
        }

        public function normalize(array $payload): array
        {
            throw new RuntimeException('unmappable row');
        }
    };
}

/**
 * @param  array<string, mixed>  $payload
 * @return array{source_table: string, external_id: string, payload: array<string, mixed>}
 */
function ingestRow(string $externalId, array $payload): array
{
    return [
        'source_table' => 'Entity_A4letter',
        'external_id' => $externalId,
        'payload' => $payload,
    ];
}

beforeEach(function () {
    $this->registry = new IngestRegistry;
    $this->registry->register('farzin', 'Entity_A4letter', ingestPassThroughNormalizer());
});

it('lands each row as one processed record keyed by the source triple', function () {
    $job = new SyncIngestRecordsJob($this->registry);

    $first = ['title' => 'نامه دعوت', 'date' => '2025-09-06', 'pdate' => '1404-06-15', 'text' => 'متن نامه'];
    $second = ['title' => 'نامه اداری', 'text' => 'متن'];

    expect($job->handle('farzin', [ingestRow('101', $first), ingestRow('102', $second)]))
        ->toBe(['synced' => 2, 'failed' => 0])
        ->and(IntegrationRecord::count())->toBe(2);

    $record = IntegrationRecord::query()->where('external_id', '101')->sole();

    // The entity_type comes from the normalizer; everything else rides the
    // record's universal columns, with the source triple as identity.
    expect($record->source)->toBe('farzin')
        ->and($record->source_table)->toBe('Entity_A4letter')
        ->and($record->entity_type)->toBe('letter')
        ->and($record->title)->toBe('نامه دعوت')
        ->and($record->date?->toDateString())->toBe('2025-09-06')
        ->and($record->pdate)->toBe('1404-06-15')
        ->and($record->data['text'])->toBe('متن نامه')
        ->and($record->status)->toBe(IntegrationRecord::STATUS_PROCESSED)
        ->and($record->error)->toBeNull()
        ->and($record->fetched_at)->not->toBeNull()
        ->and($record->processed_at)->not->toBeNull()
        ->and($record->synced_at)->not->toBeNull();
});

it('keeps the raw payload untouched in original with its canonical checksum', function () {
    $payload = ['title' => 'نامه', 'text' => 'متن', 'nested' => ['k' => 'v']];

    (new SyncIngestRecordsJob($this->registry))->handle('farzin', [ingestRow('101', $payload)]);

    $record = IntegrationRecord::query()->where('external_id', '101')->sole();

    // `original` is the audit trail a re-normalization can be replayed
    // against, and the checksum is computed over exactly that payload.
    expect($record->original)->toBe($payload)
        ->and($record->checksum)->toBe(IntegrationRecord::checksumFor($payload));
});

it('is idempotent: the same row again updates the record instead of adding one', function () {
    $job = new SyncIngestRecordsJob($this->registry);
    $row = ingestRow('101', ['title' => 'نامه دعوت', 'text' => 'متن']);

    $job->handle('farzin', [$row]);
    $id = IntegrationRecord::query()->where('external_id', '101')->sole()->id;

    // The source keeps the row until it changes, so every run re-reads it.
    $job->handle('farzin', [$row]);

    expect(IntegrationRecord::count())->toBe(1)
        ->and(IntegrationRecord::query()->where('external_id', '101')->sole()->id)->toBe($id);
});

it('refreshes the columns of a row the source changed', function () {
    $job = new SyncIngestRecordsJob($this->registry);

    $job->handle('farzin', [ingestRow('101', ['title' => 'نسخه اول', 'text' => 'متن'])]);
    $job->handle('farzin', [ingestRow('101', ['title' => 'نسخه دوم', 'text' => 'متن'])]);

    expect(IntegrationRecord::query()->where('external_id', '101')->sole()->title)
        ->toBe('نسخه دوم')
        ->and(IntegrationRecord::count())->toBe(1);
});

it('counts a row as failed, keeps the batch going, and records nothing when its normalizer throws', function () {
    Log::shouldReceive('warning')->once()->withArgs(
        fn (string $level, array $context): bool => $context['source'] === 'farzin'
            && $context['source_table'] === 'Entity_broken'
            && $context['external_id'] === '1'
            && str_contains($context['error'], 'unmappable row'),
    );

    $this->registry->register('farzin', 'Entity_broken', ingestThrowingNormalizer());

    $broken = ['source_table' => 'Entity_broken', 'external_id' => '1', 'payload' => ['x' => 1]];

    $job = new SyncIngestRecordsJob($this->registry);

    expect($job->handle('farzin', [ingestRow('101', ['title' => 'نامه', 'text' => 'متن']), $broken]))
        ->toBe(['synced' => 1, 'failed' => 1])
        ->and(IntegrationRecord::count())->toBe(1)
        ->and(IntegrationRecord::where('entity_type', 'broken')->exists())->toBeFalse();
});

it('counts a row as failed when no normalizer is registered for its table', function () {
    Log::shouldReceive('warning')->once()->withArgs(
        fn (string $level, array $context): bool => str_contains(
            $context['error'],
            'No ingest normalizer registered for [farzin:Entity_unmapped]',
        ),
    );

    $unknown = ['source_table' => 'Entity_unmapped', 'external_id' => '7', 'payload' => ['x' => 1]];

    $job = new SyncIngestRecordsJob($this->registry);

    expect($job->handle('farzin', [$unknown]))->toBe(['synced' => 0, 'failed' => 1])
        ->and(IntegrationRecord::count())->toBe(0);
});
