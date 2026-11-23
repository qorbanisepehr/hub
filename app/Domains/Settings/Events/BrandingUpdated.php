<?php

namespace App\Domains\Settings\Events;

use App\Support\Audit\BaseAuditEvent;

class BrandingUpdated extends BaseAuditEvent
{
    /**
     * @param  array<string, mixed>  $old
     * @param  array<string, mixed>  $new
     */
    public function __construct(
        private readonly array $old,
        private readonly array $new,
    ) {}

    public function eventName(): string
    {
        return 'settings.branding_updated';
    }

    public function category(): string
    {
        return 'settings';
    }

    public function description(): ?string
    {
        return 'Branding settings updated';
    }

    public function changes(): ?array
    {
        return ['old' => $this->old, 'new' => $this->new];
    }
}
