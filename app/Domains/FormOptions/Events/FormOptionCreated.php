<?php

namespace App\Domains\FormOptions\Events;

use App\Support\Audit\BaseAuditEvent;
use Illuminate\Database\Eloquent\Model;

class FormOptionCreated extends BaseAuditEvent
{
    public function __construct(
        private readonly Model $option,
    ) {}

    public function eventName(): string
    {
        return 'formoptions.option.created';
    }

    public function category(): string
    {
        return 'form-options';
    }

    public function subject(): ?array
    {
        return [
            'type' => 'form-option',
            'id' => $this->option->getKey(),
        ];
    }

    public function description(): ?string
    {
        return "Form option {$this->option->getKey()} created in group [{$this->option->group}]";
    }

    public function metadata(): ?array
    {
        return [
            'group' => $this->option->group,
            'value' => $this->option->value,
            'label' => $this->option->label,
        ];
    }
}
