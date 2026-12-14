<?php

namespace App\Domains\FormOptions\Events;

use App\Support\Audit\BaseAuditEvent;
use Illuminate\Database\Eloquent\Model;

class FormOptionUpdated extends BaseAuditEvent
{
    /**
     * @param  array<string, mixed>  $old
     * @param  array<string, mixed>  $new
     */
    public function __construct(
        private readonly Model $option,
        private readonly array $old,
        private readonly array $new,
    ) {}

    public function eventName(): string
    {
        return 'formoptions.option.updated';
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
        return "Form option {$this->option->getKey()} updated in group [{$this->option->group}]";
    }

    public function changes(): ?array
    {
        return ['old' => $this->old, 'new' => $this->new];
    }

    public function metadata(): ?array
    {
        return ['group' => $this->option->group];
    }
}
