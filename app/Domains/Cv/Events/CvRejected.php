<?php

namespace App\Domains\Cv\Events;

use App\Support\Audit\BaseAuditEvent;
use Illuminate\Database\Eloquent\Model;

class CvRejected extends BaseAuditEvent
{
    public function __construct(
        private readonly Model $cv,
        private readonly string $reason,
        private readonly ?int $reviewedBy = null,
    ) {}

    public function eventName(): string
    {
        return 'cv.rejected';
    }

    public function category(): string
    {
        return 'cv';
    }

    public function subject(): ?array
    {
        return [
            'type' => 'cv',
            'id' => $this->cv->getKey(),
        ];
    }

    public function description(): ?string
    {
        return "CV {$this->cv->getKey()} rejected";
    }

    public function metadata(): ?array
    {
        return array_filter([
            'reason' => $this->reason,
            'reviewed_by' => $this->reviewedBy,
        ], fn (mixed $value): bool => $value !== null);
    }
}
