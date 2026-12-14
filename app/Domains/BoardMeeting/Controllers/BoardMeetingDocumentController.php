<?php

namespace App\Domains\BoardMeeting\Controllers;

use App\Contracts\Documentable;
use App\Contracts\DocumentAuthorization;
use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\BoardMeeting\Requests\StoreBoardMeetingDocumentRequest;
use App\Domains\BoardMeeting\Requests\StoreBoardMeetingDocumentsBulkRequest;
use App\Domains\BoardMeeting\Requests\UpdateBoardMeetingDocumentRequest;
use App\Domains\Document\Auth\DocumentAuthorizationContext;
use App\Domains\Document\Controllers\Concerns\AuthorizesDocumentRequests;
use App\Domains\Document\Controllers\Concerns\StoresEntityDocuments;
use App\Domains\Document\Enums\DocumentAction;
use App\Domains\Document\Events\DocumentDownloaded;
use App\Domains\Document\Models\Document;
use App\Domains\Document\Models\DocumentCategory;
use App\Domains\Document\Models\DocumentUsage;
use App\Domains\Document\Resources\DocumentUsageResource;
use App\Domains\Document\Services\DocumentCapabilities;
use App\Domains\Document\Services\DocumentService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Board-meeting documents (K4 = hub Document system, CvDocumentController
 * pattern): scoped endpoints under a resolved meeting, gated by the
 * `board-meeting.documents.*` permission namespace. Meetings have no
 * sections/placements — documents attach flat to the meeting.
 *
 * The upload pipeline and the row-level authorization guards are the shared
 * ones (StoresEntityDocuments, AuthorizesDocumentRequests): this controller
 * states only the ways meetings differ — a fixed approvals category, a
 * registry number on every upload, and the meeting's own serve route.
 */
class BoardMeetingDocumentController extends Controller
{
    use AuthorizesDocumentRequests;
    use StoresEntityDocuments;

    public function __construct(
        private readonly DocumentService $documentService,
        private readonly DocumentAuthorization $documentAuthorization,
        private readonly DocumentCapabilities $documentCapabilities,
    ) {}

    public function index(Request $request, BoardMeeting $meeting): JsonResponse
    {
        $documents = $this->documentService->getForEntity($meeting);

        return response()->json([
            'data' => $documents
                ->flatMap(fn (Document $document) => $document->usages->map(
                    fn (DocumentUsage $usage) => new DocumentUsageResource($usage, $document, 'board-meeting.documents.serve'),
                ))
                ->values(),
            'capabilities' => $this->documentCapabilities->forEntity($request->user(), $meeting),
        ]);
    }

    public function store(StoreBoardMeetingDocumentRequest $request, BoardMeeting $meeting): JsonResponse
    {
        return $this->storeEntityDocument($request, $meeting);
    }

    protected function documentDomain(): string
    {
        return 'board-meeting';
    }

    /**
     * Category is fixed for meetings (idea basket, 2026-09-28): the request
     * resolves the approvals category; the UI needs no picker.
     */
    protected function documentStoreCategory(FormRequest $request): DocumentCategory
    {
        return DocumentCategory::findOrFail($request->resolvedCategoryId());
    }

    /**
     * The row-level upload check the route's capability cannot express:
     * the owner policy against the actual meeting (and its category).
     */
    protected function authorizeDocumentUpload(FormRequest $request, Documentable $entity, DocumentCategory $category): void
    {
        $this->authorizeDocumentRequest(
            $request,
            DocumentAction::Upload,
            DocumentAuthorizationContext::forOwner($entity, category: $category),
        );
    }

    /**
     * The registry number is the point of a meeting upload (vault idea
     * 567, order A): it is stored on the usage's metadata — where the
     * archive import and the export read it — not on the meeting.
     */
    protected function documentUploadMetadata(FormRequest $request): ?array
    {
        $metadata = ['registry_number' => $request->input('registry_number')];

        if ($title = $request->input('title')) {
            $metadata['title'] = $title;
        }

        if ($notes = $request->input('notes')) {
            $metadata['notes'] = $notes;
        }

        return $metadata;
    }

    /**
     * Import many مصوب in one pass. The response is a per-file report
     * (imported / skipped duplicated / failed), so a batch that mostly landed
     * is a 200 with the exceptions named — not a failed whole import. One
     * authorization for the whole batch: the capability is per meeting, not
     * per file.
     */
    public function bulkStore(StoreBoardMeetingDocumentsBulkRequest $request, BoardMeeting $meeting): JsonResponse
    {
        $category = DocumentCategory::findOrFail($request->resolvedCategoryId());

        $this->authorizeDocumentRequest(
            $request,
            DocumentAction::Upload,
            DocumentAuthorizationContext::forOwner($meeting, category: $category),
        );

        $entries = array_map(
            static fn (array $row): array => [
                'file' => $row['file'],
                'metadata' => array_filter([
                    'registry_number' => $row['registry_number'],
                    'title' => $row['title'],
                    'notes' => $row['notes'],
                ], static fn ($value) => $value !== null),
            ],
            $request->entries(),
        );

        $report = $this->documentService->bulkUpload(
            $meeting,
            $category,
            $entries,
            dedupeKey: 'registry_number',
            serveRouteName: 'board-meeting.documents.serve',
        );

        return response()->json([
            'data' => $report,
            'message' => __('document.bulk_uploaded', ['count' => count($report['imported'])]),
        ]);
    }

    /**
     * Quick-edit one resolution's filing (review table 7.3): re-state the
     * registry number and title a usage was filed under. The binding is
     * global — any usage id arrives here — so ownership is checked rather
     * than trusted: a usage that belongs to another meeting answers 404,
     * the same answer destroy gives the same URL shape.
     */
    public function update(UpdateBoardMeetingDocumentRequest $request, BoardMeeting $meeting, DocumentUsage $usage): JsonResponse
    {
        if ($usage->entity_type !== BoardMeeting::class
            || (int) $usage->entity_id !== (int) $meeting->getKey()
        ) {
            abort(404);
        }

        // The same row-level family the upload answers to. The route already
        // proved the filing capability; the policy is asked again, with the
        // upload action, against the usage's own context — correcting a
        // filing is the filing capability one step later, and a future rule
        // that restricts what this meeting's documents accept has to be able
        // to restrict the correction of one too.
        $this->authorizeDocumentRequest(
            $request,
            DocumentAction::Upload,
            DocumentAuthorizationContext::forUsage($usage),
        );

        $usage = $this->documentService->updateUsageMetadata($usage, [
            'registry_number' => $request->input('registry_number'),
            'title' => $request->input('title'),
        ]);

        $usage->loadMissing('document');

        abort_if($usage->document === null, 404);

        return response()->json([
            'data' => new DocumentUsageResource($usage, $usage->document, 'board-meeting.documents.serve'),
            'message' => __('board_meeting.resolution.updated'),
        ]);
    }

    public function destroy(Request $request, BoardMeeting $meeting, DocumentUsage $usage): JsonResponse
    {
        $this->authorizeDocumentRequest(
            $request,
            DocumentAction::Delete,
            DocumentAuthorizationContext::forUsage($usage),
        );

        $deleted = $this->documentService->deleteUsage($usage->id, $meeting);

        if (! $deleted) {
            abort(404);
        }

        return response()->json(['message' => __('document.file_deleted')]);
    }

    public function serve(Request $request, string $uuid): StreamedResponse
    {
        $document = Document::query()
            ->where('uuid', $uuid)
            ->whereHas('usages', fn ($query) => $query->where('entity_type', BoardMeeting::class))
            ->firstOrFail();

        // Row-level guard, the same one Employee and Document serve through:
        // the route permission only proves the capability — the actual policy
        // (owner unit, sensitivity, conditional rules) is enforced against
        // the document's usage. Meetings used to answer the route gate alone
        // (review table 3, row 5), which held only while no policy ever
        // restricted a meeting document — a future rule would have been
        // silently bypassed here while the other domains honored it.
        $this->authorizeDocumentUsage($request, $document, DocumentAction::Download);

        event(new DocumentDownloaded($document));

        return $this->documentService->serve($document, $request);
    }
}
