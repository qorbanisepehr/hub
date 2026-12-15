<?php

namespace App\Domains\Document\Services;

use App\Contracts\Documentable;
use App\Domains\Document\Models\DocumentUsage;
use Illuminate\Database\Eloquent\Builder;

/**
 * The usage-row read side of the document domain: the entity → usage walk
 * every consuming domain needs (list, trash, one-row lookup). Keeping it here
 * means `entity_type`/`entity_id` knowledge - and the soft-delete rules that
 * decide what counts as live or trashed - stay inside Document instead of
 * being repeated in each domain's controller.
 *
 * Write-side verbs live in {@see DocumentUsageLifecycle}.
 */
class DocumentUsageQuery
{
    /** @return Builder<DocumentUsage> */
    public function forEntity(Documentable $entity): Builder
    {
        return $this->base($entity)->with('document.category');
    }

    /** @return Builder<DocumentUsage> */
    public function trashedForEntity(Documentable $entity): Builder
    {
        return $this->base($entity)->onlyTrashed()->with('document.category');
    }

    /** The live usage row, or null when it is trashed or belongs to another entity. */
    public function find(Documentable $entity, int $usageId): ?DocumentUsage
    {
        return $this->base($entity)->whereKey($usageId)->first();
    }

    /** The trashed usage row, or null when it is live or belongs to another entity. */
    public function findTrashed(Documentable $entity, int $usageId): ?DocumentUsage
    {
        return $this->base($entity)->onlyTrashed()->whereKey($usageId)->first();
    }

    /** @return Builder<DocumentUsage> */
    private function base(Documentable $entity): Builder
    {
        return DocumentUsage::query()
            ->where('entity_type', get_class($entity))
            ->where('entity_id', $entity->getKey());
    }
}
