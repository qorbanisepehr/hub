<?php

namespace App\Domains\Cv\Events;

use App\Support\Audit\BaseAuditEvent;
use Illuminate\Database\Eloquent\Model;

class CvSubmitted extends BaseAuditEvent
{
    public function __construct(
        private readonly Model $cv,
    ) {}

    public function eventName(): string
    {
        return 'cv.submitted';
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
        return "CV {$this->cv->getKey()} submitted by its candidate";
    }
}
