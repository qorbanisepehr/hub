<?php

namespace App\Domains\BoardMeeting\Controllers;

use App\Domains\BoardMeeting\Exports\BoardMeetingSheetExport;
use App\Domains\BoardMeeting\Exports\BoardMeetingTemplateFields;
use App\Domains\BoardMeeting\Models\BoardMeeting;
use App\Domains\BoardMeeting\Requests\ExportMeetingSheetRequest;
use App\Domains\BoardMeeting\Services\SheetTemplateResolver;
use App\Support\Exports\DocumentExportService;
use App\Support\Exports\StreamedFile;
use App\Support\Exports\Templates\FileTemplate;
use App\Support\Exports\Templates\FileTemplateService;
use App\Support\Exports\Value\ExportFile;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * The printable form of ONE meeting — the detail page, on paper and in every
 * other document format the kernel offers.
 *
 * A different pipeline from the registry export on purpose: that one streams a
 * registry-wide table through the tabular kernel, and a single meeting is
 * not a table of one row. This asks the document kernel instead, the same
 * path a CV or an employee profile takes, so RTL Persian, Jalali dates and
 * font embedding are already solved rather than re-solved here.
 *
 * Split from the meeting controller (B2): four formats share one body, and
 * that body — template precedence and section selection — belongs together
 * without the registry's reads and writes around it.
 */
class BoardMeetingSheetController
{
    public function __construct(
        private readonly SheetTemplateResolver $sheetTemplates,
    ) {}

    /**
     * Gated on `board-meeting.export` — the permission that already exists for
     * putting meetings into a file — rather than on `view`. Reading a meeting
     * and taking a copy of it away are different acts, the registry export
     * already draws that line, and a sheet is a copy.
     *
     * One action per format rather than a `?format=` parameter, because the
     * route is then self-describing and the client cannot ask for a format that
     * does not exist. Both bodies are one line into {@see streamMeetingSheet}
     * precisely so they cannot drift apart.
     */
    public function exportPdf(BoardMeeting $meeting, DocumentExportService $documents, ExportMeetingSheetRequest $request): StreamedResponse
    {
        return $this->streamMeetingSheet($meeting, $documents, 'pdf', $request->sections());
    }

    /**
     * The same sheet as a Word file.
     *
     * Worth having separately and not as a flag on the PDF action: a .docx is
     * editable, and "print this meeting" and "hand me something I can change"
     * are different requests that happen to share a body. The renderer differs
     * too — Word resolves its own fonts where mPDF embeds them — but none of
     * that is the domain's business, which is the point of going through the
     * document kernel.
     */
    public function exportDocx(
        BoardMeeting $meeting,
        FileTemplateService $word,
        ExportMeetingSheetRequest $request,
    ): StreamedResponse {
        return $this->streamSheetWithTemplate(
            $meeting,
            $word,
            FileTemplate::FORMAT_DOCX,
            $request,
        );
    }

    /**
     * The same sheet as Markdown.
     *
     * The one format that is not a document at all: no font to embed, no
     * pagination, no binary container. What it buys is that the meeting becomes
     * a file you can diff, grep, paste into an issue, or hand to an agent
     * without a parser — which in a hub that runs a summarizer is not a
     * novelty. It costs the layout the other two give you, and says so in the
     * renderer's own docblock rather than pretending a pipe table can be made
     * to read right-to-left.
     *
     * A `.md` template of this domain is used when named with `?template=` or set
     * as the format's default; without one the sheet is generated. The client has
     * offered the template choice since the dialog was written — this is the
     * server honouring it.
     */
    public function exportMarkdown(
        BoardMeeting $meeting,
        FileTemplateService $files,
        ExportMeetingSheetRequest $request,
    ): StreamedResponse {
        return $this->streamSheetWithTemplate($meeting, $files, 'md', $request);
    }

    /**
     * The same sheet as JSON — the format a system on the other end reads.
     *
     * Worth an endpoint with no button behind it: an interchange surface is
     * legitimately API-first, and this is what makes a meeting legible to
     * whatever the hub is eventually wired to. The one registration in the
     * kernel gives the CV, the employee profile and the questionnaire their
     * JSON too, without a line of work in those domains.
     *
     * A `.json` template, named or default, is filled instead. A frame that does
     * not produce valid JSON is a 422 rather than a 200 with bytes the next
     * reader cannot parse: the JSON filler validates its own output.
     */
    public function exportJson(
        BoardMeeting $meeting,
        FileTemplateService $files,
        ExportMeetingSheetRequest $request,
    ): StreamedResponse {
        return $this->streamSheetWithTemplate($meeting, $files, 'json', $request);
    }

    /**
     * Resolve this request's template and render one sheet with it.
     *
     * The three format actions differ only in the format string, so the slug
     * handling lives here once: an endpoint that forgot to read `?template=` would
     * still return a file, which is the kind of drift nobody notices until the
     * template they chose is ignored.
     *
     * `without_template=1` IS THE THIRD STATE, and it is a flag rather than an empty
     * `template` because empty input is normalized to null before the controller sees
     * it — `?template=` and no parameter would be the same request. Asking for the
     * generated sheet while a default exists is the dialog's "just this once" promise,
     * so it needs a name the wire can carry.
     */
    private function streamSheetWithTemplate(
        BoardMeeting $meeting,
        FileTemplateService $files,
        string $format,
        ExportMeetingSheetRequest $request,
    ): StreamedResponse {
        $slug = $request->query('template');

        return $this->streamTemplatedSheet(
            $meeting,
            $files,
            $format,
            $request->boolean('without_template')
                ? null
                : $this->sheetTemplates->resolve(is_string($slug) ? $slug : null, $format),
            $request->sections(),
        );
    }

    /**
     * One place a meeting is rendered to a file, whatever the file is.
     *
     * `$sections` is threaded all the way down because an export dialog has to be
     * able to say what this one export contains. It reaches `document()` as an
     * argument and is never stored — see {@see ExportMeetingSheetRequest} for why
     * that distinction is the feature rather than an implementation detail.
     */
    private function streamMeetingSheet(
        BoardMeeting $meeting,
        DocumentExportService $documents,
        string $format,
        ?array $sections = null,
    ): StreamedResponse {
        return $this->streamSheet(
            $documents->run(
                app(BoardMeetingSheetExport::class),
                $meeting,
                $format,
                null,
                $sections,
            ),
            $documents,
        );
    }

    /**
     * The same, with a file template in play — see {@see FileTemplateService} for
     * which of the three paths a given template takes. Without a template, the
     * format is still threaded through: `render()` defaults to Word otherwise, and
     * a Markdown request would come back as a `.docx`.
     */
    private function streamTemplatedSheet(
        BoardMeeting $meeting,
        FileTemplateService $files,
        string $format,
        ?FileTemplate $template,
        ?array $sections = null,
    ): StreamedResponse {
        return $this->streamSheet(
            $files->render(
                app(BoardMeetingSheetExport::class),
                $meeting,
                app(BoardMeetingTemplateFields::class),
                $template,
                null,
                $format,
                $sections,
            ),
            app(DocumentExportService::class),
        );
    }

    private function streamSheet(ExportFile $file, DocumentExportService $documents): StreamedResponse
    {
        return StreamedFile::export($file, $documents->dispositionFilename($file))->download();
    }
}
