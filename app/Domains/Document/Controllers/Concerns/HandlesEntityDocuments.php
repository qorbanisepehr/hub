<?php

namespace App\Domains\Document\Controllers\Concerns;

use App\Domains\Document\Models\Document;
use App\Domains\Document\Models\DocumentUsage;
use App\Domains\Document\Resources\DocumentUsageResource;
use App\Domains\Document\Services\DocumentCapabilities;
use App\Domains\Document\Services\DocumentService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Shared public document surface for the two candidate entities (Cv and
 * Questionnaire): list documents, upload one, delete a placement, serve the
 * file. These bodies used to be token-for-token twins in both domain
 * controllers — a per-domain wording or behavior change could land in one
 * copy and miss the other.
 *
 * The upload pipeline itself lives in {@see StoresEntityDocuments} so the
 * entities that resolve their subject differently (route-bound Employee and
 * BoardMeeting models rather than a granted uuid) can run the same flow
 * without colliding with the list/serve/destroy signatures this trait
 * declares for its own routes.
 *
 * Consuming controllers supply per-entity facts via the abstract hooks and
 * already promote `DocumentService` + `DocumentCapabilities`. The
 * domain-specific request class stays on the controller's `store()`
 * signature so Laravel resolves it for validation; the trait worker receives
 * the validated instance.
 *
 * @property DocumentService $documentService
 * @property DocumentCapabilities $documentCapabilities
 */
trait HandlesEntityDocuments
{
    use StoresEntityDocuments;

    public function index(Request $request, string $uuid): JsonResponse
    {
        $entity = $request->attributes->get('granted_resource');

        $documents = $this->documentService->getForEntity($entity);

        return response()->json([
            'data' => $documents
                ->flatMap(fn (Document $document) => $document->usages->map(
                    fn (DocumentUsage $usage) => new DocumentUsageResource($usage, $document, $this->documentServeRoute()),
                ))
                ->values(),
            'capabilities' => $this->documentCapabilities->forEntity($request->user(), $entity),
        ]);
    }

    public function storeDocument(FormRequest $request): JsonResponse
    {
        return $this->storeEntityDocument($request, $request->attributes->get('granted_resource'));
    }

    public function destroy(Request $request, string $uuid, int $usageId): JsonResponse
    {
        $entity = $request->attributes->get('granted_resource');

        $deleted = $this->documentService->deleteUsage($usageId, $entity);

        if (! $deleted) {
            abort(404);
        }

        return response()->json(['message' => __('document.file_deleted')]);
    }

    public function serve(string $uuid, Request $request): StreamedResponse
    {
        $document = Document::query()
            ->where('uuid', $uuid)
            ->whereHas('usages')
            ->firstOrFail();

        return $this->documentService->serve($document, $request);
    }

    public function requirements(): JsonResponse
    {
        return response()->json([
            'data' => $this->documentRequirements(),
        ]);
    }
}
