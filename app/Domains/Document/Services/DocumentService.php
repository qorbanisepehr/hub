<?php

namespace App\Domains\Document\Services;

use App\Contracts\Documentable;
use App\Domains\Document\Models\Document;
use App\Domains\Document\Models\DocumentCategory;
use App\Domains\Document\Models\DocumentUsage;
use App\Domains\Document\Repositories\DocumentRepositoryInterface;
use App\Rules\DocumentImageDimensions;
use App\Support\Sections\SectionDefinition;
use App\Support\Sections\SectionRegistryLocator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * The document domain's public face and its read side (review B11): what a
 * caller can ask about documents that already exist — their two names, the
 * bytes behind them, the list on an entity — behind the one class callers
 * have always resolved.
 *
 * The three write-side seams that made this a 780-line service now belong
 * to their own classes, and the methods below forward to them:
 *
 * - {@see DocumentUploader} — getting files onto entities (upload, bulk
 *   import, library copy) and the pipeline's read-after-write queries;
 * - {@see DocumentUsageLifecycle} — the removal verbs (delete, trash,
 *   restore, force-delete) and their locking discipline;
 * - {@see DocumentRequirementValidator} — the completeness and
 *   per-placement file judgments, whose image-dimension half is the
 *   {@see DocumentImageDimensions} rule a FormRequest can
 *   declare directly.
 *
 * Callers (controllers, traits, resources, importers) keep resolving this
 * class, so no signature moved; the work behind each signature has.
 */
class DocumentService
{
    public function __construct(
        private DocumentRepositoryInterface $repository,
        private SectionRegistryLocator $sectionRegistries,
        private DocumentUploader $uploader,
        private DocumentUsageLifecycle $usageLifecycle,
        private DocumentRequirementValidator $requirementValidator,
    ) {}

    /**
     * Build both name variants of a document in a single pass over its owner
     * and placement: the user-facing display name ("12345 — کارت ملی —
     * فرزند 1") and an ASCII slug for file-system-safe file names
     * ("12345-national-card-child-1"). Each part has its own ASCII source
     * (personnel code, category slug, section-provided key slug); Persian
     * labels are never transliterated. The original upload name is
     * intentionally not exposed to clients.
     *
     * @return array{name: string, slug: string}
     */
    public function structureNames(Document $document, DocumentUsage $usage): array
    {
        $entity = $usage->resolveEntity();

        $section = null;
        if ($usage->entity_type !== null) {
            $registry = $this->sectionRegistries->forEntityType($usage->entity_type);
            $section = $registry?->sectionForDocumentPlacement($usage->section_key, $usage->field_key);
        }

        $owner = $entity instanceof Documentable ? $entity->getDocumentOwnerLabel() : null;
        [$fieldLabel, $fieldSlug] = $this->fieldKeyNames($usage, $section, $entity);

        $name = implode(' — ', array_filter([
            $owner,
            $document->category?->name ?? __('document.document'),
            $fieldLabel,
        ], static fn (?string $part): bool => $part !== null && $part !== ''));

        $slugParts = array_filter(
            array_map(
                static fn (?string $part): ?string => $part !== null ? Str::slug($part) : null,
                [$owner, $document->category?->slug ?? 'document', $fieldSlug],
            ),
            static fn (?string $part): bool => $part !== null && $part !== '',
        );

        return [
            'name' => $name,
            'slug' => $slugParts !== [] ? implode('-', $slugParts) : 'document',
        ];
    }

    public function structureName(Document $document, DocumentUsage $usage): string
    {
        return $this->structureNames($document, $usage)['name'];
    }

    public function structureNameSlug(Document $document, DocumentUsage $usage): string
    {
        return $this->structureNames($document, $usage)['slug'];
    }

    /**
     * Placement naming resolution done once per document: the owning section
     * labels AND slugs its own field keys; anything else falls back to the
     * generic ordinal rule for repeater-style keys like "edu-0". Labels use
     * plain digits by convention — Persian rendering stays client-side.
     *
     * @return array{0: ?string, 1: ?string} label, slug
     */
    private function fieldKeyNames(DocumentUsage $usage, ?SectionDefinition $section, ?Model $entity): array
    {
        $fieldKey = $usage->field_key;

        if ($fieldKey === null || $fieldKey === '') {
            return [null, null];
        }

        $label = $entity instanceof Documentable
            ? $section?->documentFieldKeyLabel($entity, $fieldKey)
            : null;
        $slug = $entity instanceof Documentable
            ? $section?->documentFieldKeySlug($entity, $fieldKey)
            : null;

        if (($label === null || $slug === null) && preg_match('/^[a-z]+-(\d+)$/', $fieldKey, $matches)) {
            $ordinal = (string) ((int) $matches[1] + 1);
            $label ??= $ordinal;
            $slug ??= $ordinal;
        }

        return [$label, $slug];
    }

    /**
     * Build the file name used when a document is saved/downloaded.
     * ASCII-only: the slug variant of the structure name, so saved files
     * stay portable across filesystems, archives and download managers
     * (e.g. "12345-national-card-child-1.pdf"). The original upload name is
     * intentionally never used; the stored extension is appended so the
     * saved file opens correctly.
     */
    public function downloadName(Document $document, ?DocumentUsage $usage = null): string
    {
        if ($usage === null) {
            $usage = $document->usages()
                ->whereNull('deleted_at')
                ->orderBy('id')
                ->first();
        }

        $base = $usage
            ? $this->structureNames($document, $usage)['slug']
            : ($document->category?->slug ?? 'document');

        $extension = pathinfo($document->path, PATHINFO_EXTENSION);

        return $extension !== '' ? "{$base}.{$extension}" : $base;
    }

    /**
     * @see DocumentUploader::upload()
     */
    public function upload(
        Documentable $entity,
        UploadedFile $file,
        DocumentCategory $category,
        ?string $sectionKey = null,
        ?string $fieldKey = null,
        ?array $metadata = null,
    ): Document {
        return $this->uploader->upload($entity, $file, $category, $sectionKey, $fieldKey, $metadata);
    }

    /**
     * @see DocumentUploader::bulkUpload()
     */
    public function bulkUpload(
        Documentable $entity,
        DocumentCategory $category,
        array $entries,
        string $dedupeKey,
        string $serveRouteName,
    ): array {
        return $this->uploader->bulkUpload($entity, $category, $entries, $dedupeKey, $serveRouteName);
    }

    /**
     * @see DocumentUploader::uploadFromLibrary()
     */
    public function uploadFromLibrary(
        Documentable $entity,
        Document $source,
        ?string $sectionKey = null,
        ?string $fieldKey = null,
        ?array $metadata = null,
    ): Document {
        return $this->uploader->uploadFromLibrary($entity, $source, $sectionKey, $fieldKey, $metadata);
    }

    /**
     * @see DocumentUploader::newestUsageFor()
     */
    public function newestUsageFor(Documentable $entity, int $documentId, ?string $fieldKey = null, ?string $notes = null): DocumentUsage
    {
        return $this->uploader->newestUsageFor($entity, $documentId, $fieldKey, $notes);
    }

    /**
     * @see DocumentUploader::documentPayload()
     *
     * @return array<string, mixed>
     */
    public function documentPayload(Document $document, DocumentUsage $usage, string $serveRouteName): array
    {
        return $this->uploader->documentPayload($document, $usage, $serveRouteName);
    }

    /**
     * @see DocumentUploader::usageCountForPlacement()
     */
    public function usageCountForPlacement(Documentable $entity, int $categoryId, ?string $fieldKey = null, ?string $notes = null): int
    {
        return $this->uploader->usageCountForPlacement($entity, $categoryId, $fieldKey, $notes);
    }

    /**
     * @see DocumentUsageLifecycle::deleteUsage()
     */
    public function deleteUsage(int $usageId, Documentable $entity): bool
    {
        return $this->usageLifecycle->deleteUsage($usageId, $entity);
    }

    /**
     * @see DocumentUsageLifecycle::trashUsage()
     */
    public function trashUsage(int $usageId, Documentable $entity): bool
    {
        return $this->usageLifecycle->trashUsage($usageId, $entity);
    }

    /**
     * @see DocumentUsageLifecycle::restoreUsage()
     */
    public function restoreUsage(int $usageId, Documentable $entity): bool
    {
        return $this->usageLifecycle->restoreUsage($usageId, $entity);
    }

    /**
     * @see DocumentUsageLifecycle::forceDeleteUsage()
     */
    public function forceDeleteUsage(int $usageId, Documentable $entity): bool
    {
        return $this->usageLifecycle->forceDeleteUsage($usageId, $entity);
    }

    /**
     * @see DocumentUsageLifecycle::updateUsageMetadata()
     *
     * @param  array<string, mixed>  $metadata
     */
    public function updateUsageMetadata(DocumentUsage $usage, array $metadata): DocumentUsage
    {
        return $this->usageLifecycle->updateUsageMetadata($usage, $metadata);
    }

    /**
     * @see DocumentRequirementValidator::validateRequirements()
     *
     * @param  array<string, array<string, mixed>>  $requirements
     * @return array<string, array<int, string>>
     */
    public function validateRequirements(Documentable $entity, array $requirements = []): array
    {
        return $this->requirementValidator->validateRequirements($entity, $requirements);
    }

    /**
     * @see DocumentRequirementValidator::validateDocument()
     *
     * @param  array<string, mixed>  $requirements
     * @return list<string>
     */
    public function validateDocument(
        UploadedFile $file,
        array $requirements,
    ): array {
        return $this->requirementValidator->validateDocument($file, $requirements);
    }

    /**
     * Get all documents for an entity, optionally filtered by section placement.
     *
     * @return Collection
     */
    public function getForEntity(Documentable $entity, ?string $sectionKey = null)
    {
        return $this->repository->getForEntity($entity, $sectionKey);
    }

    /**
     * Decode a JSON request field into an array (null-safe).
     *
     * @return array<string, mixed>|null
     */
    public function decodeJson(?string $value): ?array
    {
        if (! $value) {
            return null;
        }

        $decoded = json_decode($value, true);

        return is_array($decoded) ? $decoded : null;
    }

    /**
     * Serve a document file with optional thumbnail and download branches.
     */
    public function serve(Document $document, Request $request): StreamedResponse
    {
        $disk = $document->disk;
        $path = $document->path;

        if ($request->boolean('thumbnail')) {
            $thumbPath = $this->repository->getThumbnailPath($path);

            if (Storage::disk($disk)->exists($thumbPath)) {
                return Storage::disk($disk)->response($thumbPath);
            }
        }

        if (! Storage::disk($disk)->exists($path)) {
            abort(404);
        }

        if ($request->boolean('download')) {
            return Storage::disk($disk)->download($path, $this->downloadName($document));
        }

        return Storage::disk($disk)->response($path);
    }
}
