<?php

namespace App\Domains\Settings\Events;

use App\Domains\Settings\Enums\BrandingImageType;
use App\Support\Audit\BaseAuditEvent;

class BrandingImageUploaded extends BaseAuditEvent
{
    public function __construct(
        private readonly BrandingImageType $type,
        private readonly string $filename,
    ) {}

    public function eventName(): string
    {
        return 'settings.branding_image_uploaded';
    }

    public function category(): string
    {
        return 'settings';
    }

    public function description(): ?string
    {
        return "Branding {$this->type->value} uploaded";
    }

    public function metadata(): ?array
    {
        return [
            'type' => $this->type->value,
            'filename' => $this->filename,
        ];
    }
}
