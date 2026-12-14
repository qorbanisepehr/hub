<?php

namespace App\Domains\Settings\Events;

use App\Domains\Settings\Enums\BrandingImageType;
use App\Support\Audit\BaseAuditEvent;

class BrandingImageDeleted extends BaseAuditEvent
{
    public function __construct(
        private readonly BrandingImageType $type,
    ) {}

    public function eventName(): string
    {
        return 'settings.branding_image_deleted';
    }

    public function category(): string
    {
        return 'settings';
    }

    public function description(): ?string
    {
        return "Branding {$this->type->value} removed";
    }

    public function metadata(): ?array
    {
        return ['type' => $this->type->value];
    }
}
