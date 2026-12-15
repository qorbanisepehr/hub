<?php

use App\Providers\AppServiceProvider;
use App\Providers\AuditServiceProvider;
use App\Providers\CoreRepositoryServiceProvider;
use App\Providers\ExportKernelServiceProvider;
use App\Providers\ExternalGatewayServiceProvider;
use App\Providers\IngestServiceProvider;
use App\Providers\NotificationServiceProvider;
use App\Providers\PermissionServiceProvider;
use App\Providers\RateLimitServiceProvider;
use App\Providers\TaggingServiceProvider;

return [
    ExternalGatewayServiceProvider::class,
    IngestServiceProvider::class,
    CoreRepositoryServiceProvider::class,
    ExportKernelServiceProvider::class,
    AppServiceProvider::class,
    AuditServiceProvider::class,
    NotificationServiceProvider::class,
    PermissionServiceProvider::class,
    RateLimitServiceProvider::class,
    TaggingServiceProvider::class,
];
