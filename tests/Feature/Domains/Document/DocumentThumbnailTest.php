<?php

use App\Domains\Document\Jobs\GenerateDocumentThumbnail;
use App\Domains\Document\Models\Document;
use App\Domains\Document\Repositories\DocumentRepositoryInterface;
use App\Domains\Document\Services\DocumentService;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/*
|--------------------------------------------------------------------------
| B1 regression — thumbnail generation and serving
|--------------------------------------------------------------------------
|
| Thumbnails are always encoded as WebP, but the derived path used to keep
| the source's extension (photo.jpg → photo_thumb.jpg): the stored bytes
| were WebP while the served Content-Type claimed the original format.
| The GD false-returns were also unguarded (loader failure and allocation
| failure surfaced as TypeError) and neither image was released with
| imagedestroy(), leaking memory in long-lived queue workers. These tests
| pin the .webp path convention, real WebP bytes on disk, the honest
| Content-Type through serve(), and graceful skipping of corrupt input.
|
*/

function thumbnailSourceDocument(string $path, string $contents, int $size, string $mimeType = 'image/jpeg'): Document
{
    $disk = config('documents.storage_disk', 'local');

    Storage::disk($disk)->put($path, $contents);

    return Document::create([
        'category_id' => personnelDocumentCategory('photo', 'تصویر پرسنلی')->id,
        'original_name' => basename($path),
        'mime_type' => $mimeType,
        'size' => $size,
        'disk' => $disk,
        'path' => $path,
        'hash' => str_repeat('b', 64),
    ]);
}

function thumbnailJpegBytes(int $width = 640, int $height = 480): string
{
    $upload = UploadedFile::fake()->image('photo.jpg', $width, $height);

    return file_get_contents($upload->getRealPath());
}

describe('thumbnail path convention', function () {
    it('derives a .webp path regardless of the source extension', function () {
        $repository = app(DocumentRepositoryInterface::class);

        expect($repository->getThumbnailPath('employee/1/documents/photo.jpg'))
            ->toBe('employee/1/documents/photo_thumb.webp')
            ->and($repository->getThumbnailPath('employee/1/documents/photo.png'))
            ->toBe('employee/1/documents/photo_thumb.webp')
            ->and($repository->getThumbnailPath('employee/1/documents/photo.webp'))
            ->toBe('employee/1/documents/photo_thumb.webp');
    });
});

describe('GenerateDocumentThumbnail', function () {
    it('stores real WebP bytes under the .webp path', function () {
        Storage::fake('local');
        $bytes = thumbnailJpegBytes();
        $document = thumbnailSourceDocument('employee/1/documents/photo.jpg', $bytes, strlen($bytes));

        (new GenerateDocumentThumbnail($document))->handle(app(DocumentRepositoryInterface::class));

        $thumbPath = app(DocumentRepositoryInterface::class)->getThumbnailPath($document->path);

        expect(Storage::disk($document->disk)->exists($thumbPath))->toBeTrue();

        $thumbBytes = Storage::disk($document->disk)->get($thumbPath);

        // RIFF….WEBP — the container signature of a real WebP file, so the
        // bytes match the extension the path now promises.
        expect(substr($thumbBytes, 0, 4))->toBe('RIFF')
            ->and(substr($thumbBytes, 8, 4))->toBe('WEBP');
    });

    it('serves the thumbnail with an honest image/webp content type', function () {
        Storage::fake('local');
        $bytes = thumbnailJpegBytes();
        $document = thumbnailSourceDocument('employee/1/documents/photo.jpg', $bytes, strlen($bytes));

        (new GenerateDocumentThumbnail($document))->handle(app(DocumentRepositoryInterface::class));

        $response = app(DocumentService::class)->serve($document, Request::create('/serve?thumbnail=1'));

        expect($response->headers->get('Content-Type'))->toContain('image/webp');
    });

    it('skips unreadable images without throwing', function () {
        Storage::fake('local');
        $document = thumbnailSourceDocument(
            'employee/1/documents/corrupt.jpg',
            'definitely not a jpeg',
            21,
        );

        (new GenerateDocumentThumbnail($document))->handle(app(DocumentRepositoryInterface::class));

        $thumbPath = app(DocumentRepositoryInterface::class)->getThumbnailPath($document->path);

        expect(Storage::disk($document->disk)->exists($thumbPath))->toBeFalse();
    });

    it('leaves the source file untouched', function () {
        Storage::fake('local');
        $bytes = thumbnailJpegBytes();
        $document = thumbnailSourceDocument('employee/1/documents/photo.jpg', $bytes, strlen($bytes));

        (new GenerateDocumentThumbnail($document))->handle(app(DocumentRepositoryInterface::class));

        expect(Storage::disk($document->disk)->get($document->path))->toBe($bytes);
    });
});
