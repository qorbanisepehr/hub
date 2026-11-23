<?php

namespace App\Domains\Tagging\Events;

use App\Support\Audit\BaseAuditEvent;
use Illuminate\Database\Eloquent\Model;

class TagCreated extends BaseAuditEvent
{
    public function __construct(
        private readonly Model $tag,
    ) {}

    public function eventName(): string
    {
        return 'tagging.tag.created';
    }

    public function category(): string
    {
        return 'tagging';
    }

    public function subject(): ?array
    {
        return [
            'type' => 'tag',
            'id' => $this->tag->getKey(),
        ];
    }

    public function description(): ?string
    {
        return "Tag [{$this->tag->slug}] created";
    }

    public function metadata(): ?array
    {
        return [
            'slug' => $this->tag->slug,
            'name' => $this->tag->name,
        ];
    }
}
