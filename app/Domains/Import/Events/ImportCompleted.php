<?php

namespace App\Domains\Import\Events;

use App\Support\Audit\BaseAuditEvent;

/**
 * One auditable record per completed import run — tabular (spreadsheet) and
 * document-bundle arms alike. The per-row outcomes stay in the run's own
 * report; the audit trail records that a bulk write happened, who drove it,
 * and how it landed in aggregate.
 */
class ImportCompleted extends BaseAuditEvent
{
    /**
     * @param  array<string, int>  $counts
     */
    public function __construct(
        private readonly string $entity,
        private readonly string $kind,
        private readonly array $counts,
        private readonly ?string $file = null,
    ) {}

    public function eventName(): string
    {
        return 'import.completed';
    }

    public function category(): string
    {
        return 'import';
    }

    public function description(): ?string
    {
        $summary = collect($this->counts)
            ->map(fn (int $count, string $key): string => "{$key}: {$count}")
            ->implode(', ');

        return "Import of [{$this->entity}] ({$this->kind}) completed — {$summary}";
    }

    public function metadata(): ?array
    {
        return [
            'entity' => $this->entity,
            'kind' => $this->kind,
            'counts' => $this->counts,
            'file' => $this->file,
        ];
    }
}
