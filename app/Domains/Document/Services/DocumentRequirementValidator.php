<?php

namespace App\Domains\Document\Services;

use App\Contracts\Documentable;
use App\Domains\Document\Controllers\Concerns\StoresEntityDocuments;
use App\Domains\Document\Models\Document;
use App\Domains\Document\Models\DocumentCategory;
use App\Domains\Document\Repositories\DocumentRepositoryInterface;
use App\Rules\DocumentImageDimensions;
use Illuminate\Http\UploadedFile;

/**
 * The judgment side of the document domain (review B11 — this seam used to
 * live inside the 780-line DocumentService): does this entity carry
 * everything its section definitions call for, and does this file satisfy
 * the requirement its placement declares?
 *
 * The answers are lists of translated messages, not exceptions, because both
 * callers merge them into a 422 the client can render field by field —
 * CvService and QuestionnaireService fold validateRequirements() into their
 * submission answers, and the shared upload pipeline
 * ({@see StoresEntityDocuments})
 * answers validateDocument() the same way.
 *
 * The image-dimension half is not hand-rolled here: it runs the same
 * {@see DocumentImageDimensions} rule a FormRequest can declare, so the
 * constraint has one implementation and two doors — the pipeline's list
 * shape and the framework's validator bag.
 */
class DocumentRequirementValidator
{
    public function __construct(
        private readonly DocumentRepositoryInterface $repository,
    ) {}

    /**
     * Validate that all required documents are present for an entity.
     *
     * @param  array<string, array<string, mixed>>  $requirements  Per-category requirements (from section definitions)
     * @return array<string, array<int, string>>
     */
    public function validateRequirements(Documentable $entity, array $requirements = []): array
    {
        $requiredSlugs = array_keys(array_filter(
            $requirements,
            static fn (array $config) => (bool) ($config['required'] ?? false),
        ));

        if (empty($requiredSlugs)) {
            return [];
        }

        $present = $this->repository->getForEntity($entity)
            ->flatMap(fn (Document $document) => $document->category?->slug ? [$document->category->slug] : [])
            ->unique()
            ->values()
            ->all();

        $missing = array_values(array_diff($requiredSlugs, $present));

        if (empty($missing)) {
            return [];
        }

        $names = DocumentCategory::whereIn('slug', $missing)->pluck('name', 'slug')->all();

        $errors = [];
        foreach ($missing as $slug) {
            $errors["documents.{$slug}"] = [
                __('questionnaire.documents.missing', ['document' => $names[$slug] ?? $slug]),
            ];
        }

        return $errors;
    }

    /**
     * Validate an uploaded file against the requirement its placement
     * declares — file size, allowed MIME types, and (through the shared
     * rule) image dimensions. Every violated constraint contributes its own
     * translated message, in the pipeline's list shape.
     *
     * @param  array<string, mixed>  $requirements
     * @return list<string>
     */
    public function validateDocument(
        UploadedFile $file,
        array $requirements,
    ): array {
        $errors = [];

        // ── File Size Validation ──
        $fileSize = $file->getSize();

        if (isset($requirements['min_file_size']) && $fileSize < $requirements['min_file_size']) {
            $minSize = $this->formatFileSize($requirements['min_file_size']);
            $errors[] = __('validation.min_file_size', ['size' => $minSize]);
        }

        if (isset($requirements['max_file_size']) && $fileSize > $requirements['max_file_size']) {
            $maxSize = $this->formatFileSize($requirements['max_file_size']);
            $errors[] = __('validation.max_file_size', ['size' => $maxSize]);
        }

        // ── MIME Type Validation ──
        if (isset($requirements['mime_types'])) {
            $mimeType = $file->getMimeType();
            if (! in_array($mimeType, $requirements['mime_types'])) {
                $allowed = implode(', ', $requirements['mime_types']);
                $errors[] = __('validation.invalid_mime_type', ['allowed' => $allowed]);
            }
        }

        // ── Image Dimensions Validation ──
        if (isset($requirements['dimensions'])) {
            // The rule is consumed exactly the way the framework would
            // consume it in a FormRequest: called with the file, feeding
            // every failure to a closure. Collecting the calls keeps the
            // pipeline's "one message per violated constraint" answer while
            // the constraint itself lives in one place.
            (new DocumentImageDimensions($requirements['dimensions']))
                ->validate('file', $file, static function (string $message) use (&$errors): void {
                    $errors[] = $message;
                });
        }

        return $errors;
    }

    private function formatFileSize(int $bytes): string
    {
        if ($bytes >= 1048576) {
            return round($bytes / 1048576, 1).' MB';
        }
        if ($bytes >= 1024) {
            return round($bytes / 1024, 1).' KB';
        }

        return $bytes.' bytes';
    }
}
