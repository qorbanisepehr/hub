<?php

use App\Contracts\External\InboxGateway;
use App\Domains\Document\Models\DocumentUsage;
use App\Domains\Document\Repositories\DocumentRepositoryInterface;
use App\Domains\Document\Services\DocumentUploader;
use App\Domains\Employee\Models\Employee;
use App\Domains\Reporting\Reports\UnifiedInbox\Sources\GatewayInboxSource;
use App\Domains\Tagging\Events\TagDeleted;
use App\Domains\Tagging\Models\Tag;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Debug\ExceptionHandler;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Storage;
use Mockery;
use RuntimeException;
use Throwable;

/*
|--------------------------------------------------------------------------
| B13 regression — error discipline
|--------------------------------------------------------------------------
|
| Three silent-failure paths from the review: the unified inbox swallowed
| a source's Throwable without reporting it (a programming error was
| indistinguishable from a dead external service); bulkUpload handed the
| raw exception message to the client (a path or SQL fragment could leak
| into the browser); and the tag destroy endpoint fired its audit event
| BEFORE the delete, so a failed delete still left an audit record of a
| deletion that never happened.
|
*/

describe('unified inbox source failure', function () {
    it('reports the cause while still answering unavailable', function () {
        $handler = Mockery::mock(ExceptionHandler::class);
        $handler->shouldReceive('report')
            ->once()
            ->withArgs(fn (Throwable $e): bool => str_contains($e->getMessage(), 'external system down'));
        $this->app->instance(ExceptionHandler::class, $handler);

        $gateway = new class implements InboxGateway
        {
            public function inbox(?CarbonImmutable $from, ?CarbonImmutable $to): array
            {
                throw new RuntimeException('external system down');
            }
        };

        $result = (new GatewayInboxSource('bizagi', 'Bizagi', $gateway))->fetch(null, null);

        expect($result->status)->toBe('unavailable')
            ->and($result->source)->toBe('bizagi');
    });
});

describe('bulk upload failure reason', function () {
    it('carries a translated reason, never the raw exception message', function () {
        Storage::fake('local');
        $employee = Employee::factory()->create();
        $category = personnelDocumentCategory('contract', 'قرارداد');

        $leakyRepository = Mockery::mock(DocumentRepositoryInterface::class);
        $leakyRepository->shouldReceive('create')
            ->once()
            ->andThrow(new RuntimeException('SQLSTATE[HY000] /var/www/hrhub/storage secret path leak'));
        $leakyRepository->shouldReceive('deleteUsageById')->never();

        // The failure is injected where the work now lives: the uploader
        // owns the batch loop and its report, so the mock plugs straight
        // into it.
        $service = new DocumentUploader($leakyRepository);

        $report = $service->bulkUpload(
            $employee,
            $category,
            [['file' => UploadedFile::fake()->create('a.pdf', 20), 'metadata' => ['registry_number' => 'R-1']]],
            'registry_number',
            'employees.documents.serve',
        );

        expect($report['failed'])->toHaveCount(1)
            ->and($report['failed'][0]['file'])->toBe('a.pdf')
            ->and($report['failed'][0]['reason'])->toBe(__('document.import_file_failed'))
            ->and($report['failed'][0]['reason'])->not->toContain('SQLSTATE')
            ->and($report['failed'][0]['reason'])->not->toContain('/var/www')
            ->and(DocumentUsage::query()->exists())->toBeFalse();
    });
});

describe('tag deletion audit ordering', function () {
    it('fires TagDeleted only after the delete has happened', function () {
        $tag = Tag::create(['name' => 'تست ترتیب', 'slug' => 'order-test']);
        $user = createUserWithPermissions(['tag.manage']);

        $tagExistedWhenEventFired = null;
        Event::listen(TagDeleted::class, function () use ($tag, &$tagExistedWhenEventFired): void {
            $tagExistedWhenEventFired = Tag::query()->whereKey($tag->id)->exists();
        });

        $this->actingAs($user)
            ->deleteJson("/api/tags/{$tag->id}")
            ->assertOk();

        // The write is already committed when the audit event fires — the
        // old order announced a deletion before performing it.
        expect($tagExistedWhenEventFired)->toBeFalse()
            ->and(Tag::query()->whereKey($tag->id)->exists())->toBeFalse();
    });
});
