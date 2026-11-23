<?php

namespace App\Domains\Cv\Controllers;

use App\Contracts\Authorization;
use App\Domains\Cv\Exports\CvDocument;
use App\Domains\Cv\Models\Cv;
use App\Domains\Cv\Resources\CvResource;
use App\Domains\Cv\Services\CvService;
use App\Domains\FormOptions\Services\FormOptionService;
use App\Domains\Questionnaire\Resources\QuestionnaireResource;
use App\Support\Exports\DocumentExportService;
use App\Support\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Routing\Controller;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CvBankController extends Controller
{
    private const SORTABLE = [
        'created_at',
        'updated_at',
        'version',
        'first_name',
        'last_name',
        'full_name',
        'mobile',
        'email',
        'status',
    ];

    private const SEARCHABLE = [
        'first_name',
        'last_name',
        'email',
        'mobile',
    ];

    public function __construct(
        private Authorization $authorization,
        private CvService $cvService,
        private DocumentExportService $documents,
        private FormOptionService $formOptions,
    ) {}

    /**
     * The UI sorts the combined name column under one id; the database sorts
     * by the leading first name.
     */
    private function sortColumn(string $id): string
    {
        return $id === 'full_name' ? 'first_name' : $id;
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Cv::query()
            ->with('documentUsages.document')
            ->with('reviewer.employee')
            ->with('reviewer.activeRole');

        $this->authorization->scope($request->user(), 'cv.view', $query);

        ListQuery::search($query, ListQuery::filter($request), self::SEARCHABLE);

        ListQuery::validateDateFilters($request);

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('status_not')) {
            $query->where('status', '!=', $request->input('status_not'));
        }

        foreach (['mobile_verified' => 'mobile_verified_at', 'email_verified' => 'email_verified_at'] as $param => $column) {
            if (! $request->has($param)) {
                continue;
            }

            if (filter_var($request->input($param), FILTER_VALIDATE_BOOLEAN)) {
                $query->whereNotNull($column);
            } else {
                $query->whereNull($column);
            }
        }

        if ($request->filled('date_from')) {
            $query->where('created_at', '>=', $request->input('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->where('created_at', '<=', $request->input('date_to'));
        }

        $query->orderBy(
            $this->sortColumn(ListQuery::sort($request, self::SORTABLE, 'created_at')),
            ListQuery::order($request),
        );

        $paginator = $query->paginate(ListQuery::perPage($request));
        CvResource::preloadLifecycleUsers($request, $paginator->items());

        return CvResource::collection($paginator);
    }

    public function show(Request $request, string $cv): JsonResponse
    {
        $model = $this->resolveCv($cv, [
            'questionnaire',
            'documentUsages.document',
            'reviewer.employee',
            'reviewer.activeRole',
        ]);

        $this->authorization->authorize($request->user(), 'cv.view', $model);
        CvResource::preloadLifecycleUsers($request, [$model]);

        return response()->json([
            'data' => new CvResource($model),
        ]);
    }

    public function createQuestionnaire(Request $request, string $cv): JsonResponse
    {
        $model = $this->resolveCv($cv);

        $this->authorization->authorize($request->user(), 'cv.create-questionnaire', $model);

        $questionnaire = $this->cvService->createQuestionnaireFromCv(
            $model,
            $request->user()?->getKey(),
        );

        return response()->json([
            'data' => new QuestionnaireResource($questionnaire),
            'message' => __('cv.questionnaire_created'),
        ], 201);
    }

    /**
     * The printable CV document (PDF/Word) for one bank record. Gated by the
     * same cv.view permission as show(); accepts the uuid or the numeric id
     * exactly like show() (implicit binding would only resolve the id).
     */
    public function document(Request $request, string $cv): StreamedResponse|JsonResponse
    {
        $model = $this->resolveCv($cv);

        $this->authorization->authorize($request->user(), 'cv.view', $model);

        $format = $request->query('format', 'pdf');

        if (! in_array($format, ['pdf', 'docx'], true)) {
            return response()->json(['message' => __('authorization.format_not_supported')], 422);
        }

        $file = $this->documents->run(
            new CvDocument($this->cvService, $this->formOptions),
            $model,
            $format,
        );

        return response()->streamDownload(function () use ($file): void {
            $stream = fopen('php://output', 'w');
            $file->copyTo($stream);
        }, $this->documents->dispositionFilename($file), [
            'Content-Type' => $file->mimeType,
            'Cache-Control' => 'no-store',
        ]);
    }

    /**
     * Resolve a bank record by its stable uuid or its numeric id — the twin
     * of QuestionnaireManagementController::resolveQuestionnaire(). The two
     * lookups never share an OR branch, and the shape of the reference
     * decides which column is queried: on PostgreSQL a uuid column
     * comparison with a plain integer aborts the whole query (22P02), and a
     * non-numeric, non-uuid reference aborts the id comparison the same
     * way — anything that is neither is a clean 404, never a 500.
     *
     * @param  list<string>  $with
     */
    private function resolveCv(string $cv, array $with = []): Cv
    {
        if (Str::isUuid($cv)) {
            return Cv::with($with)->where('uuid', $cv)->firstOrFail();
        }

        if (! ctype_digit($cv)) {
            throw new ModelNotFoundException;
        }

        return Cv::with($with)->where('id', (int) $cv)->firstOrFail();
    }
}
