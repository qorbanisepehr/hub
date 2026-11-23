<?php

namespace App\Domains\Tagging\Events;

use App\Support\Audit\BaseAuditEvent;
use Illuminate\Database\Eloquent\Model;

class TagUpdated extends BaseAuditEvent
{
    /**
     * @param  array<string, mixed>  $old
     * @param  array<string, mixed>  $new
     */
    public function __construct(
        private readonly Model $tag,
        private readonly array $old,
        private readonly array $new,
    ) {}

    public function eventName(): string
    {
        return 'tagging.tag.updated';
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
        return "Tag [{$this->tag->slug}] updated";
    }

    public function changes(): ?array
    {
        return ['old' => $this->old, 'new' => $this->new];
    }
}
