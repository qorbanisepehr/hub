<?php

use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\Document\Exceptions\DocumentLimitExceeded;
use App\Domains\Document\Models\Document;
use App\Domains\Document\Models\DocumentUsage;
use App\Domains\Document\Services\DocumentService;
use App\Domains\Employee\Models\Employee;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

/**
 * A category slug OUTSIDE the employee document requirements map: the
 * per-category pre-check (max_files per required slug) must stay silent so
 * the refusal under test comes from the entity-total cap inside the upload
 * transaction — not from the category limit 'resume' carries.
 */
function uploadLimitDocumentCategory(string $slug = 'misc-upload'): \App\Domains\Document\Models\DocumentCategory
{
    return \App\Domains\Document\Models\DocumentCategory::create([
        'name' => 'مدرک',
        'slug' => $slug,
        'type' => \App\Domains\Document\Models\DocumentCategory::TYPE_PERSONNEL,
    ]);
}

/**
 * The per-entity document cap is enforced inside DocumentService::upload()'s
 * write transaction (entity row locked, usage count re-checked there), so it
 * holds for every upload path — including board meetings, which never had a
 * controller-level pre-check — and a refused upload leaves neither a document
 * row nor a stored file behind.
 */
describe('document upload limits', function () {
    it('refuses an employee upload past the entity total cap', function () {
        Storage::fake('local');
        config()->set('documents.employee.max_files', 2);

        $user = createUserWithPermissions(['employee.documents.upload', 'employee.documents.view']);
        $employee = Employee::factory()->create();
        $category = uploadLimitDocumentCategory();

        foreach (['a.pdf', 'b.pdf'] as $name) {
            $this->actingAs($user)
                ->postJson("/api/employees/{$employee->id}/documents", [
                    'document_category_id' => $category->id,
                    'file' => UploadedFile::fake()->createWithContent($name, 'content'),
                    'section_key' => 'documents',
                    'field_key' => 'main',
                ])
                ->assertCreated();
        }

        $this->actingAs($user)
            ->postJson("/api/employees/{$employee->id}/documents", [
                'document_category_id' => $category->id,
                'file' => UploadedFile::fake()->createWithContent('c.pdf', 'content'),
                'section_key' => 'documents',
                'field_key' => 'main',
            ])
            ->assertStatus(422)
            ->assertJsonPath('message', __('document.total_max_files_reached', ['count' => 2]));

        expect(Document::count())->toBe(2)
            ->and(DocumentUsage::count())->toBe(2);
    });

    it('leaves no stored file behind a refused upload', function () {
        Storage::fake('local');
        config()->set('documents.employee.max_files', 1);

        $user = createUserWithPermissions(['employee.documents.upload']);
        $employee = Employee::factory()->create();
        $category = uploadLimitDocumentCategory();

        $this->actingAs($user)
            ->postJson("/api/employees/{$employee->id}/documents", [
                'document_category_id' => $category->id,
                'file' => UploadedFile::fake()->createWithContent('a.pdf', 'content'),
                'section_key' => 'documents',
                'field_key' => 'main',
            ])
            ->assertCreated();

        $this->actingAs($user)
            ->postJson("/api/employees/{$employee->id}/documents", [
                'document_category_id' => $category->id,
                'file' => UploadedFile::fake()->createWithContent('b.pdf', 'other-content'),
                'section_key' => 'documents',
                'field_key' => 'main',
            ])
            ->assertStatus(422);

        // Distinct content ⇒ distinct storage path, so the refused upload's
        // own file must be gone and only the accepted one remains on disk.
        expect(Storage::disk('local')->allFiles())->toHaveCount(1);
    });

    it('enforces the total cap on board meetings, which have no controller pre-check', function () {
        Storage::fake('local');
        config()->set('documents.board-meeting.max_files', 1);

        $meeting = BoardMeeting::factory()->create();
        $category = uploadLimitDocumentCategory('approvals');
        $service = app(DocumentService::class);

        $service->upload($meeting, UploadedFile::fake()->createWithContent('a.pdf', 'content'), $category);

        expect(DocumentUsage::query()
            ->where('entity_type', BoardMeeting::class)
            ->where('entity_id', $meeting->id)
            ->count())->toBe(1);

        // The second upload refuses inside the write transaction.
        $service->upload($meeting, UploadedFile::fake()->createWithContent('b.pdf', 'other-content'), $category);
    })->throws(DocumentLimitExceeded::class);
});
