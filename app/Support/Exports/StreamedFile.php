<?php

namespace App\Support\Exports;

use App\Support\Exports\Value\ExportFile;
use Closure;
use LogicException;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * The one way export bytes leave the system: a streamed download response
 * with uniform headers. Ten call sites used to roll their own
 * streamDownload with drifting behavior — one missing Cache-Control, one
 * stray fclose, three different temp-file cleanups — and this class is the
 * consolidation: same bytes, same headers, same cleanup discipline
 * everywhere.
 */
final class StreamedFile
{
    private function __construct(
        private readonly Closure $send,
        private readonly string $filename,
        private readonly string $mimeType,
        private readonly ?Closure $afterSend = null,
    ) {}

    /**
     * An ExportFile produced by the export kernel — streamed from memory
     * when it carries a stream, read from disk when it carries a path.
     * $filename overrides the download name (callers pass the service's
     * disposition filename so non-ASCII names survive per RFC 5987).
     */
    public static function export(ExportFile $file, ?string $filename = null): self
    {
        return new self(
            send: static function () use ($file): void {
                if ($file->stream !== null) {
                    $file->copyTo(fopen('php://output', 'w'));

                    return;
                }

                if ($file->path !== null) {
                    readfile($file->path);

                    return;
                }

                throw new LogicException('The export file carries neither a stream nor a path.');
            },
            filename: $filename ?? $file->filename,
            mimeType: $file->mimeType,
        );
    }

    /**
     * A file that already sits on disk under its own name (zip bundles,
     * stored archives). $afterSend runs in the response's finally — e.g.
     * deleting a temp file whether or not the stream succeeded.
     */
    public static function fromDisk(string $path, string $filename, string $mimeType, ?Closure $afterSend = null): self
    {
        return new self(
            send: static function () use ($path): void {
                if (readfile($path) === false) {
                    throw new LogicException("Unable to stream [{$path}].");
                }
            },
            filename: $filename,
            mimeType: $mimeType,
            afterSend: $afterSend,
        );
    }

    /**
     * A custom payload (e.g. an already-open read stream from a store).
     * The escape hatch for bytes that are neither an ExportFile nor a
     * plain path — headers and cleanup discipline still come from here.
     */
    public static function callback(Closure $send, string $filename, string $mimeType, ?Closure $afterSend = null): self
    {
        return new self(send: $send, filename: $filename, mimeType: $mimeType, afterSend: $afterSend);
    }

    public function download(): StreamedResponse
    {
        return response()->streamDownload(function (): void {
            try {
                ($this->send)();
            } finally {
                if ($this->afterSend !== null) {
                    ($this->afterSend)();
                }
            }
        }, $this->filename, [
            'Content-Type' => $this->mimeType,
            'Cache-Control' => 'no-store',
        ]);
    }
}
