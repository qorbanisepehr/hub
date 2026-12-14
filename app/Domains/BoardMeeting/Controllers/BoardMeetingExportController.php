<?php

namespace App\Domains\BoardMeeting\Controllers;

use App\Domains\BoardMeeting\Exports\BoardMeetingExporter;
use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\BoardMeeting\Requests\BoardMeetingListRequest;
use App\Domains\BoardMeeting\Services\BoardMeetingListQuery;
use App\Support\Exports\Concerns\StreamsTabularExports;
use App\Support\Exports\ExportService;
use App\Support\Exports\Value\ExportColumn;
use App\Support\Exports\Value\ExportOptions;
use App\Support\Exports\Value\ExportRequest;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * The registry-wide table exports: the column catalog the client export
 * dialog offers, and the streamed file it asks for.
 *
 * Split from the meeting controller (B2) because a table of many meetings and
 * one meeting as a document are different pipelines — this one goes through
 * the tabular kernel, while {@see BoardMeetingSheetController} asks the
 * document kernel — and a controller holding both was a controller whose
 * constructor knew about every export path in the domain.
 *
 * The registry is read-and-curate: this controller reads it, through the
 * same scoping as the list, and never writes it.
 */
class BoardMeetingExportController
{
    use StreamsTabularExports;

    public function __construct(
        private readonly ExportService $exports,
        private readonly BoardMeetingListQuery $listQuery,
    ) {}

    /**
     * The selector catalog for the client export dialog.
     */
    public function exportFields(): JsonResponse
    {
        $fields = collect((new BoardMeetingExporter(BoardMeeting::query()))->columns())
            ->map(fn (ExportColumn $column) => $column->toArray())
            ->values();

        return response()->json(['data' => $fields]);
    }

    /**
     * Streamed registry export. The query is scoped by the same rules and
     * filters as index(), so an export never shows more than the list the
     * user is allowed to see. For PDF/Word the exporter's own title and
     * the kernel's sync row limit apply.
     */
    public function export(BoardMeetingListRequest $request): StreamedResponse|JsonResponse
    {
        $format = $request->query('format', 'xlsx');

        if (! in_array($format, ['xlsx', 'csv', 'pdf', 'docx'], true)) {
            return response()->json(['message' => __('authorization.format_not_supported')], 422);
        }

        $file = $this->exports->run(
            new BoardMeetingExporter($this->listQuery->scoped($request)),
            new ExportRequest(
                fields: self::exportFieldsQuery($request),
                format: $format,
                options: in_array($format, ['pdf', 'docx'], true)
                    ? new ExportOptions
                    : BoardMeetingExporter::defaultOptions($format),
                presentation: self::exportPresentationQuery($request),
            ),
        );

        return $this->streamExport($this->exports, $file);
    }
}
