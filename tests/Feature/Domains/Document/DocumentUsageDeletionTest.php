<?php

use App\Domains\Document\Models\Document;
use App\Domains\Document\Models\DocumentUsage;
use App\Domains\Document\Repositories\DocumentRepositoryInterface;
use App\Domains\Document\Services\DocumentService;
use App\Domains\Document\Services\DocumentUsageLifecycle;
use App\Domains\Employee\Models\Employee;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

/*
|--------------------------------------------------------------------------
| B1 regression — document usage deletion
|--------------------------------------------------------------------------
|
| deleteUsage()/forceDeleteUsage() unlink (or purge) a usage and, when the
| document is left without any usage, remove the document and its file.
| Those writes used to run outside a transaction with a bare count-then-
| delete pattern: a mid-flow failure left the usage deleted while the
| document survived, and the "last usage" check only counted live rows, so
| a document whose sibling usage sat in the trash was destroyed together
| with the restorable trashed row (FK cascade). These tests pin both the
| atomicity and the trash-safe semantics. The row-lock half of the fix
| (serializing the count against concurrent writers) only bites on real
| database engines and is documented in the service docblock.
|
*/

function seedDocumentWithUsage(Employee $employee, array $usageAttributes = []): array
{
    $disk = config('documents.storage_disk', 'local');
    $path = 'documents/'.Str::uuid()->toString().'.pdf';

    Storage::disk($disk)->put($path, 'document-content');

    $document = Document::create([
        'category_id' => personnelDocumentCategory('resume', 'رزومه')->id,
        'original_name' => 'cv.pdf',
        'mime_type' => 'application/pdf',
        'size' => 16,
        'disk' => $disk,
        'path' => $path,
        'hash' => str_repeat('a', 64),
    ]);

    $usage = DocumentUsage::create(array_merge([
        'document_id' => $document->id,
        'entity_type' => $employee::class,
        'entity_id' => $employee->id,
    ], $usageAttributes));

    return [$document, $usage];
}

describe('deleteUsage atomicity', function () {
    it('rolls the usage deletion back when the document cleanup fails', function () {
        Storage::fake('local');
        $employee = Employee::factory()->create();
        [$document, $usage] = seedDocumentWithUsage($employee);

        $failingRepository = Mockery::mock(DocumentRepositoryInterface::class);
        // The mock must delete for real, like the repository it stands in
        // for — and that means a HARD delete: ->delete() on a SoftDeletes
        // model only soft-deletes, the withTrashed() remainder count never
        // reaches zero, and the failing document cleanup is never reached.
        $failingRepository->shouldReceive('deleteUsageById')->once()->andReturnUsing(function () use ($usage): bool {
            DocumentUsage::query()->whereKey($usage->id)->forceDelete();

            return true;
        });
        $failingRepository->shouldReceive('deleteDocument')->once()->andThrow(new RuntimeException('disk unavailable'));

        // The failure is injected where the work now lives: the lifecycle
        // owns the unlink-and-cleanup decision, so the mock plugs straight
        // into it.
        $service = new DocumentUsageLifecycle($failingRepository);

        expect(fn () => $service->deleteUsage($usage->id, $employee))
            ->toThrow(RuntimeException::class);

        // The unlink must not survive the failure of the cleanup it feeds.
        expect(DocumentUsage::query()->whereKey($usage->id)->exists())->toBeTrue();
    });

    it('removes the document and its file when the last usage is unlinked', function () {
        Storage::fake('local');
        $employee = Employee::factory()->create();
        [$document, $usage] = seedDocumentWithUsage($employee);

        $deleted = app(DocumentService::class)->deleteUsage($usage->id, $employee);

        expect($deleted)->toBeTrue()
            ->and(Document::withTrashed()->whereKey($document->id)->exists())->toBeFalse()
            ->and(Storage::disk($document->disk)->exists($document->path))->toBeFalse();
    });
});

describe('deleteUsage keeps trashed siblings restorable', function () {
    it('does not destroy the document while a trashed usage can still be restored', function () {
        Storage::fake('local');
        $employee = Employee::factory()->create();
        [$document, $liveUsage] = seedDocumentWithUsage($employee, ['section_key' => 'documents']);
        $trashedUsage = DocumentUsage::create([
            'document_id' => $document->id,
            'entity_type' => $employee::class,
            'entity_id' => $employee->id,
            'section_key' => 'documents',
            'metadata' => ['notes' => 'later'],
        ]);
        $trashedUsage->delete();

        $deleted = app(DocumentService::class)->deleteUsage($liveUsage->id, $employee);

        // The document survives so the trashed sibling keeps its restore
        // path — the cascade would have destroyed it alongside the file.
        expect($deleted)->toBeTrue()
            ->and(Document::withTrashed()->whereKey($document->id)->exists())->toBeTrue()
            ->and(Storage::disk($document->disk)->exists($document->path))->toBeTrue()
            ->and(app(DocumentService::class)->restoreUsage($trashedUsage->id, $employee))->toBeTrue()
            ->and($trashedUsage->fresh()->deleted_at)->toBeNull();
    });
});

describe('forceDeleteUsage atomicity and semantics', function () {
    it('rolls the purge back when the document cleanup fails', function () {
        Storage::fake('local');
        $employee = Employee::factory()->create();
        [$document, $usage] = seedDocumentWithUsage($employee);
        $usage->delete();

        $failingRepository = Mockery::mock(DocumentRepositoryInterface::class);
        $failingRepository->shouldReceive('deleteDocument')->once()->andThrow(new RuntimeException('disk unavailable'));

        $service = new DocumentUsageLifecycle($failingRepository);

        expect(fn () => $service->forceDeleteUsage($usage->id, $employee))
            ->toThrow(RuntimeException::class);

        expect(DocumentUsage::withTrashed()->whereKey($usage->id)->exists())->toBeTrue();
    });

    it('purges the document only when no usage row remains at all', function () {
        Storage::fake('local');
        $employee = Employee::factory()->create();
        [$document, $target] = seedDocumentWithUsage($employee, ['section_key' => 'documents']);
        $target->delete();
        $otherTrashed = DocumentUsage::create([
            'document_id' => $document->id,
            'entity_type' => $employee::class,
            'entity_id' => $employee->id,
            'section_key' => 'documents',
        ]);
        $otherTrashed->delete();

        $purged = app(DocumentService::class)->forceDeleteUsage($target->id, $employee);

        // The explicitly purged usage is gone, but the sibling trashed usage
        // still holds the document (and its file) until it is purged too.
        expect($purged)->toBeTrue()
            ->and(DocumentUsage::withTrashed()->whereKey($target->id)->exists())->toBeFalse()
            ->and(Document::withTrashed()->whereKey($document->id)->exists())->toBeTrue();

        $purgedLast = app(DocumentService::class)->forceDeleteUsage($otherTrashed->id, $employee);

        expect($purgedLast)->toBeTrue()
            ->and(Document::withTrashed()->whereKey($document->id)->exists())->toBeFalse()
            ->and(Storage::disk($document->disk)->exists($document->path))->toBeFalse();
    });
});
