<?php

namespace App\Domains\Document\Services;

use App\Contracts\Documentable;
use App\Domains\Document\Events\DocumentDeleted;
use App\Domains\Document\Events\DocumentRestored;
use App\Domains\Document\Models\Document;
use App\Domains\Document\Models\DocumentUsage;
use App\Domains\Document\Repositories\DocumentRepositoryInterface;
use Illuminate\Support\Facades\DB;

/**
 * The usage-row write side of the document domain (review B11 — this seam
 * used to live inside the 780-line DocumentService): the four verbs that
 * take a placement away from an entity, and the one that re-states a
 * usage's human metadata without touching the file or its placement.
 *
 * Two of them are terminal and decide, inside one transaction on a locked
 * document row, whether the file and its document record may go too: a
 * document survives while ANY usage row still points at it, live or
 * trashed, because a trashed sibling still promises a restore path. Two of
 * them are the trash pair (soft-delete, restore) that only ever move the
 * usage row — the file is kept by design.
 *
 * Writes arrive from everywhere (upload, restore, re-attach), so the lock
 * discipline is the point of this class: the remaining-usage decision is
 * made against the truth, never against a snapshot a racing insert
 * invalidates a moment later. Getting files ONTO entities is
 * {@see DocumentUploader}'s job.
 */
class DocumentUsageLifecycle
{
    public function __construct(
        private readonly DocumentRepositoryInterface $repository,
    ) {}

    /**
     * Remove a single document usage (unlink from one category/record),
     * keeping the file when the document is shared elsewhere. When no usage
     * row remains at all — live or trashed — the file and the document
     * record are removed, inside one transaction on a locked document row
     * (see lockDocumentRow) so the decision cannot race a concurrent usage
     * writer.
     */
    public function deleteUsage(int $usageId, Documentable $entity): bool
    {
        return DB::transaction(function () use ($usageId, $entity): bool {
            $usage = DocumentUsage::query()
                ->whereKey($usageId)
                ->where('entity_type', get_class($entity))
                ->where('entity_id', $entity->getKey())
                ->first();

            if (! $usage) {
                return false;
            }

            $document = $usage->document;

            // Serialize concurrent usage writers (restore, re-attach) on the
            // document row for the rest of this transaction — the upload path
            // takes the entity row for the same reason — so the remaining-
            // usage count below is decided against the truth, not against a
            // snapshot a racing insert invalidates a moment later.
            $this->lockDocumentRow($document);

            $this->repository->deleteUsageById($usageId, get_class($entity), $entity->getKey());

            if ($document && $this->remainingUsageCount($document) === 0) {
                $this->repository->deleteDocument($document);
            }

            return true;
        });
    }

    /**
     * Soft-delete a single usage (move it to the trash). The file and the
     * document record are kept so the usage can be restored later.
     */
    public function trashUsage(int $usageId, Documentable $entity): bool
    {
        $usage = DocumentUsage::query()
            ->whereKey($usageId)
            ->where('entity_type', get_class($entity))
            ->where('entity_id', $entity->getKey())
            ->first();

        if (! $usage) {
            return false;
        }

        $usage->delete();

        event(new DocumentDeleted($usageId, get_class($entity), $entity->getKey()));

        return true;
    }

    /**
     * Restore a soft-deleted usage so it appears again on the entity.
     */
    public function restoreUsage(int $usageId, Documentable $entity): bool
    {
        $usage = DocumentUsage::query()
            ->withTrashed()
            ->whereKey($usageId)
            ->where('entity_type', get_class($entity))
            ->where('entity_id', $entity->getKey())
            ->first();

        if (! $usage) {
            return false;
        }

        $usage->restore();

        event(new DocumentRestored($usageId, get_class($entity), $entity->getKey()));

        return true;
    }

    /**
     * Permanently delete a trashed usage (file + record when nothing shares
     * the document anymore). Runs in one transaction on the locked document
     * row; the document only goes when no usage row at all remains, so
     * sibling trashed usages keep their restore path.
     */
    public function forceDeleteUsage(int $usageId, Documentable $entity): bool
    {
        return DB::transaction(function () use ($usageId, $entity): bool {
            $usage = DocumentUsage::query()
                ->withTrashed()
                ->whereKey($usageId)
                ->where('entity_type', get_class($entity))
                ->where('entity_id', $entity->getKey())
                ->first();

            if (! $usage) {
                return false;
            }

            $document = $usage->document;

            $this->lockDocumentRow($document);

            $usage->forceDelete();

            if ($document && $this->remainingUsageCount($document) === 0) {
                $this->repository->deleteDocument($document);
            }

            return true;
        });
    }

    /**
     * Re-state the human keys of a usage's metadata (board-meeting
     * resolutions, review table 7.3). The caller names the keys it owns;
     * this method merges them into whatever the usage already carries — a
     * null value removes its key rather than writing a literal null — so
     * the write is a re-statement, not a replacement, and keys another
     * writer left (notes, form data) survive. The file, the category and
     * the placement are not metadata's to touch.
     *
     * @param  array<string, mixed>  $metadata
     */
    public function updateUsageMetadata(DocumentUsage $usage, array $metadata): DocumentUsage
    {
        $merged = $usage->metadata ?? [];

        foreach ($metadata as $key => $value) {
            if ($value === null) {
                unset($merged[$key]);

                continue;
            }

            $merged[$key] = $value;
        }

        $usage->metadata = $merged;
        $usage->save();

        return $usage;
    }

    /**
     * Hold the document row (FOR UPDATE) for the rest of the current
     * transaction so concurrent usage writers serialize against the
     * "is anything left?" decision: usage inserts block on the parent row
     * through the foreign-key key-share lock, and any future attach flow
     * can take the same lock explicitly. A null document (usage whose
     * document already went away) needs no lock.
     */
    private function lockDocumentRow(?Document $document): void
    {
        if ($document !== null) {
            Document::query()
                ->whereKey($document->getKey())
                ->lockForUpdate()
                ->first();
        }
    }

    /**
     * Usage rows still tied to the document, live OR trashed. The document
     * and its file may only be removed when this is zero: the FK cascade
     * hard-deletes every usage row, so a document that still has trashed
     * usages must survive until they are restored or explicitly purged —
     * counting only live usages would quietly destroy the restore path the
     * trash flow promises.
     */
    private function remainingUsageCount(Document $document): int
    {
        return DocumentUsage::withTrashed()
            ->where('document_id', $document->getKey())
            ->count();
    }
}
