<?php

use App\Support\Exports\DocumentExportService;
use App\Support\Exports\ExportService;
use App\Support\Exports\StreamedFile;
use App\Support\Exports\Value\ExportFile;
use App\Support\Imports\ImportService;
use Illuminate\Routing\Exceptions\StreamedResponseException;
use LogicException;

/*
|--------------------------------------------------------------------------
| B4 regression — the StreamedFile kernel and registry-driven formats
|--------------------------------------------------------------------------
|
| Ten controllers used to roll their own streamDownload with drifting
| headers (one missing Cache-Control, one stray fclose, three temp-file
| cleanups) and their own hardcoded format allowlists. Both now have a
| single home: StreamedFile for the bytes+headers+cleanup contract, the
| registries for which formats exist (writers/renderers for exports,
| readers for fill-and-import templates — a template the import side
| cannot read back is a trap, not a feature).
|
*/

describe('StreamedFile', function () {
    it('streams an in-memory export with uniform headers', function () {
        $stream = fopen('php://temp', 'r+');
        fwrite($stream, 'export-bytes');
        $file = new ExportFile('report.csv', 'text/csv', $stream);

        $response = StreamedFile::export($file, 'fallback-name.csv')->download();

        expect($response->headers->get('Content-Type'))->toBe('text/csv')
            ->and($response->headers->get('Cache-Control'))->toContain('no-store')
            ->and($response->headers->get('Content-Disposition'))->toContain('fallback-name.csv');

        ob_start();
        $response->sendContent();

        expect(ob_get_clean())->toBe('export-bytes');
    });

    it('streams a disk file and always runs the cleanup', function () {
        $path = sys_get_temp_dir().'/streamed-file-test-'.uniqid().'.zip';
        file_put_contents($path, 'zip-bytes');
        $cleaned = false;

        $response = StreamedFile::fromDisk(
            $path,
            'bundle.zip',
            'application/zip',
            afterSend: function () use (&$cleaned): void {
                $cleaned = true;
            },
        )->download();

        ob_start();
        $response->sendContent();

        expect(ob_get_clean())->toBe('zip-bytes')
            ->and($cleaned)->toBeTrue();
    });

    it('runs the cleanup even when the payload fails', function () {
        $cleaned = false;

        $response = StreamedFile::callback(
            static fn (): never => throw new LogicException('payload exploded'),
            'bundle.zip',
            'application/zip',
            afterSend: function () use (&$cleaned): void {
                $cleaned = true;
            },
        )->download();

        // Laravel's streamDownload wraps mid-stream failures in its
        // StreamedResponseException (carrying the original message) — the
        // wrapper, not the raw LogicException, is the asserted contract.
        expect(fn (): mixed => $response->sendContent())->toThrow(StreamedResponseException::class, 'payload exploded')
            ->and($cleaned)->toBeTrue();
    });

    it('streams a path-only export file from disk', function () {
        $path = sys_get_temp_dir().'/streamed-file-test-'.uniqid().'.csv';
        file_put_contents($path, 'path-bytes');
        $file = ExportFile::fromPath($path, 'report.csv', 'text/csv');

        $response = StreamedFile::export($file)->download();

        ob_start();
        $response->sendContent();

        expect(ob_get_clean())->toBe('path-bytes')
            ->and($response->headers->get('Cache-Control'))->toContain('no-store');
    });
});

describe('registry-driven format lists', function () {
    it('answers format questions from the registries, not copied lists', function () {
        expect(app(ExportService::class)->tabularFormats())->toContain('csv', 'tsv', 'jsonl', 'xlsx')
            ->and(app(ExportService::class)->documentFormats())->toContain('pdf', 'docx', 'md', 'json')
            ->and(app(DocumentExportService::class)->formats())->toContain('pdf', 'docx')
            ->and(app(ImportService::class)->templateFormats())->toBe(['csv', 'xlsx']);
    });

    it('rejects a format that no registry knows', function () {
        $user = createUserWithPermissions(['employee.export']);

        $this->actingAs($user)
            ->getJson('/api/employees/export?format=wibble')
            ->assertStatus(422);
    });

    it('accepts a tabular format the writer registry offers beyond the old hardcoded list', function () {
        $user = createUserWithPermissions(['employee.export']);

        // tsv/jsonl are registered writers — the endpoint answers the
        // registry, and the registry alone.
        $this->actingAs($user)
            ->getJson('/api/employees/export?format=jsonl')
            ->assertOk();
    });
});
