<?php

namespace App\Domains\Document\Resources;

use App\Domains\Document\Models\Document;
use App\Domains\Document\Models\DocumentUsage;
use App\Domains\Document\Services\DocumentService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The one payload shape for a document's placement on an entity — a usage
 * rendered with the document it points at.
 *
 * Used to be hand-built in three places that had to agree: the array method
 * on DocumentService (the "superset"), a private copy on CvResource with
 * two keys missing, and the consumers of both. Two builders for one concept
 * is how a field lands in one shape and not the other without anything
 * turning red. The shape lives here now; the service's payload method is a
 * thin resolver over this class for its own report rows, and CvResource
 * delegates the same way.
 *
 * The document is passed alongside the usage rather than read from the
 * relation because the callers hold it already — the store flows from the
 * upload they just made, the list flows from the outer document loop — and
 * a resource that re-fetched it would turn every store response into one
 * more query.
 *
 * The serve route is per-domain (`cv.documents.serve`,
 * `employee.documents.serve`, `board-meeting.documents.serve`, …), so it is
 * a constructor argument rather than something the resource could guess:
 * the same usage must be able to render for whichever domain is answering.
 *
 * The superset carries the lifecycle keys (`document_id`, `deleted_at`) as
 * additive fields; consumers read the keys they know.
 */
class DocumentUsageResource extends JsonResource
{
    public function __construct(
        DocumentUsage $usage,
        private readonly Document $document,
        private readonly string $serveRouteName,
    ) {
        parent::__construct($usage);
    }

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $usage = $this->resource;
        $document = $this->document;

        $names = app(DocumentService::class)->structureNames($document, $usage);

        return [
            'id' => $document->id,
            'usage_id' => $usage->id,
            'document_id' => $document->id,
            'uuid' => $document->uuid,
            'mime_type' => $document->mime_type,
            'size' => $document->size,
            'category' => $document->category ? [
                'id' => $document->category->id,
                'name' => $document->category->name,
                'slug' => $document->category->slug,
            ] : null,
            'structure_name' => $names['name'],
            'structure_name_slug' => $names['slug'],
            'section_key' => $usage->section_key,
            'field_key' => $usage->field_key,
            'notes' => $usage->metadata['notes'] ?? null,
            'metadata' => $usage->metadata ?? [],
            'deleted_at' => $usage->deleted_at?->toIso8601String(),
            'url' => route($this->serveRouteName, ['uuid' => $document->uuid], false),
            'download_url' => route($this->serveRouteName, ['uuid' => $document->uuid, 'download' => 1], false),
        ];
    }
}
