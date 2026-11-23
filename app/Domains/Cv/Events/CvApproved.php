<?php

namespace App\Domains\Cv\Events;

use App\Support\Audit\BaseAuditEvent;
use Illuminate\Database\Eloquent\Model;

class CvApproved extends BaseAuditEvent
{
    public function __construct(
        private readonly Model $cv,
        private readonly ?int $reviewedBy = null,
    ) {}

    public function eventName(): string
    {
        return 'cv.approved';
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
        return "CV {$this->cv->getKey()} approved";
    }

    public function metadata(): ?array
    {
        return $this->reviewedBy !== null ? ['reviewed_by' => $this->reviewedBy] : null;
    }
}
