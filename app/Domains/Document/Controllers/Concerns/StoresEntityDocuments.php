<?php

namespace App\Domains\Document\Controllers\Concerns;

use App\Contracts\Documentable;
use App\Domains\Document\Models\DocumentCategory;
use App\Domains\Document\Resources\DocumentUsageResource;
use App\Domains\Document\Services\DocumentService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\JsonResponse;

/**
 * The one upload pipeline for entity documents: draft guard, category,
 * authorization, validation, per-placement cap, metadata, the write, the
 * answer. Cv and Questionnaire reach it through
 * {@see HandlesEntityDocuments}; Employee and BoardMeeting join it directly
 * through {@see storeEntityDocument()} — the flow used to be written out
 * three times (the trait, EmployeeDocumentController::store with the same
 * five-line comment pasted in, and a third variant for meetings), and a
 * fix to the pipeline — a new validation rule, a different cap answer —
 * could land in one copy and miss the others.
 *
 * The seams between domains are hooks with defaults, so joining the
 * pipeline costs a domain exactly the ways it differs:
 *
 * - `documentDomain()` — the lang/route key, which is also the serve route
 *   name and the max-files message key. The one hook with no default:
 *   a domain that joins must say who it is.
 * - `documentRequirements()` / `documentRequirementFor()` — the per-category
 *   (default) or per-placement (Employee) requirements map; empty by default.
 * - `documentNotDraftKey()` — the "not a draft" refusal; null (no guard) by
 *   default, which is Employee and BoardMeeting's answer, while Cv and
 *   Questionnaire declare their keys.
 * - `documentStoreCategory()` — how the request names its category: an id
 *   (default) or a fixed domain category (BoardMeeting approvals).
 * - `authorizeDocumentUpload()` — the row-level upload check; the route
 *   already proved the capability, and Cv/Questionnaire are covered by the
 *   grant itself, so the default is no-op.
 * - `documentUploadMetadata()` — what rides on the usage's metadata.
 *
 * Consumers promote `DocumentService $documentService` in their
 * constructor.
 *
 * @property DocumentService $documentService
 */
trait StoresEntityDocuments
{
    /** Entity config/lang key, e.g. `cv` or `board-meeting`. */
    abstract protected function documentDomain(): string;

    /**
     * The entity's document requirements (category slug -> requirement), the
     * same array the upload worker consults for max-files limits and the
     * requirements endpoint returns. Empty by default: Employee resolves
     * per placement instead, and BoardMeeting caps nothing per category.
     *
     * @return array<string, mixed>
     */
    protected function documentRequirements(): array
    {
        return [];
    }

    /**
     * The not-draft failure translation key of the owning domain, or null
     * when the entity has no draft concept to guard (Employee, BoardMeeting).
     * Cv and Questionnaire declare their keys; the keys sit differently
     * (`cv.not_draft` vs `questionnaire.questionnaire.not_draft`), so one
     * derivation does not fit both.
     */
    protected function documentNotDraftKey(): ?string
    {
        return null;
    }

    /**
     * Store a document onto an entity the caller already resolved — the
     * route-bound model (Employee, BoardMeeting) or the granted resource
     * (Cv, Questionnaire via {@see HandlesEntityDocuments::storeDocument()}).
     */
    public function storeEntityDocument(FormRequest $request, Documentable $entity): JsonResponse
    {
        $notDraftKey = $this->documentNotDraftKey();

        if ($notDraftKey !== null && ! $entity->isDraft()) {
            return response()->json([
                'message' => __($notDraftKey),
            ], 422);
        }

        $category = $this->documentStoreCategory($request);

        $this->authorizeDocumentUpload($request, $entity, $category);

        $file = $request->file('file');

        $sectionKey = $request->input('section_key');
        $fieldKey = $request->input('field_key');
        $notes = $request->input('notes');

        $requirement = $this->documentRequirementFor($category, $sectionKey, $fieldKey);

        $validationErrors = $this->documentService->validateDocument($file, $requirement ?? []);

        if (! empty($validationErrors)) {
            return response()->json([
                'message' => $validationErrors[0],
                'errors' => $validationErrors,
            ], 422);
        }

        if ($requirement !== null && ($max = $requirement['max_files'] ?? null) !== null) {
            $usageCount = $this->documentService->usageCountForPlacement($entity, $category->id, $fieldKey, $notes);

            if ($usageCount >= $max) {
                return response()->json([
                    'message' => __($this->documentDomain().'.documents.max_files_reached', ['count' => $max]),
                ], 422);
            }
        }

        // The entity-wide cap is enforced inside DocumentService::upload()'s
        // write transaction (row lock + re-count), not here: a pre-check at
        // this point is a check-then-act race two parallel uploads sail
        // through, and only the upload itself is in a position to count what
        // the racing requests have already committed.

        $metadata = $this->documentUploadMetadata($request);

        $document = $this->documentService->upload(
            $entity,
            $file,
            $category,
            $sectionKey,
            $fieldKey,
            $metadata !== [] && $metadata !== null ? $metadata : null,
        );

        $usage = $this->documentService->newestUsageFor($entity, $document->id, $fieldKey, $notes);

        return response()->json([
            'data' => new DocumentUsageResource($usage, $document, $this->documentServeRoute()),
            'message' => __('document.document_uploaded'),
        ], 201);
    }

    /**
     * The category this upload lands in: the request's id by default
     * (Cv, Questionnaire, Employee), or a fixed domain category a legacy
     * client cannot choose (BoardMeeting approvals).
     */
    protected function documentStoreCategory(FormRequest $request): DocumentCategory
    {
        return DocumentCategory::where('id', $request->document_category_id)->firstOrFail();
    }

    /**
     * The row-level upload check. The route middleware already proved the
     * capability; Cv and Questionnaire are covered by the grant that resolved
     * their entity, so the default is no-op and the domains with an owner
     * policy (Employee, BoardMeeting) override it.
     */
    protected function authorizeDocumentUpload(FormRequest $request, Documentable $entity, DocumentCategory $category): void
    {
        //
    }

    /**
     * The requirement the upload must satisfy: the domain's category-keyed
     * map by default; Employee resolves per placement instead.
     *
     * @return array<string, mixed>|null
     */
    protected function documentRequirementFor(DocumentCategory $category, ?string $sectionKey, ?string $fieldKey): ?array
    {
        return $this->documentRequirements()[$category->slug] ?? null;
    }

    /**
     * What rides on the usage's metadata — the shared three keys by default;
     * BoardMeeting adds its registry number and title.
     *
     * @return array<string, mixed>|null
     */
    protected function documentUploadMetadata(FormRequest $request): ?array
    {
        return array_filter([
            'notes' => $request->input('notes'),
            'meta' => $this->documentService->decodeJson($request->input('meta')),
            'form_data' => $this->documentService->decodeJson($request->input('form_data')),
        ], fn ($value) => $value !== null);
    }

    /**
     * The route that serves a stored document's bytes to its owner — every
     * payload response links its usages against it, keyed by the domain.
     */
    private function documentServeRoute(): string
    {
        return $this->documentDomain().'.documents.serve';
    }
}
