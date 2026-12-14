<?php

namespace App\Domains\Document\Exceptions;

/**
 * Thrown when an entity already carries its configured maximum number of
 * documents and another upload is attempted.
 *
 * The cap is enforced inside DocumentService::upload()'s write transaction
 * — with the entity's row locked — so the count a request just read is still
 * the count that matters when its own INSERT lands. Two uploads racing the
 * last free slot both count the same usages; only one wins, the other gets
 * this exception, and neither orphans a document row or a file on disk.
 */
final class DocumentLimitExceeded extends \RuntimeException
{
    public function __construct(
        public readonly int $limit,
    ) {
        parent::__construct("Document upload would exceed the entity's file limit ({$limit}).");
    }
}
