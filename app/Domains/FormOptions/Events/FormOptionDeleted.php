<?php

namespace App\Domains\FormOptions\Events;

use App\Support\Audit\BaseAuditEvent;
use Illuminate\Database\Eloquent\Model;

class FormOptionDeleted extends BaseAuditEvent
{
    public function __construct(
        private readonly string $group,
        private readonly int|string $id,
        private readonly string $value,
    ) {}

    public function eventName(): string
    {
        return 'formoptions.option.deleted';
    }

    public function category(): string
    {
        return 'form-options';
    }

    public function subject(): ?array
    {
        return [
            'type' => 'form-option',
            'id' => $this->id,
        ];
    }

    public function description(): ?string
    {
        return "Form option {$this->id} deleted from group [{$this->group}]";
    }

    public function metadata(): ?array
    {
        return [
            'group' => $this->group,
            'value' => $this->value,
        ];
    }
}
