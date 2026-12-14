<?php

return [
    // The permission cache is only as useful as the store it lives on: the
    // key embeds the global AuthorizationVersion (bumped by every role,
    // permission, group and assignment change), so a durable store carries
    // no staleness risk — it just stops the role/permission chain being
    // rebuilt from the database on every request. Defaults to the app's own
    // CACHE_STORE; override per-environment with RBAC_CACHE_STORE.
    'cache_store' => env('RBAC_CACHE_STORE', env('CACHE_STORE', 'array')),
    'matrix_manager_types' => [
        'project' => 'مدیر پروژه',
        'functional' => 'مدیر عملکردی',
        'technical' => 'مدیر فنی',
    ],
];
