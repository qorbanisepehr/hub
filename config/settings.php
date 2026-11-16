<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Settings Storage
    |--------------------------------------------------------------------------
    |
    | Settings are persisted as one small JSON file per key under the storage
    | path below (see FileSettingsRepository). The path is configurable so it
    | can be pointed elsewhere (e.g. a shared volume) if needed.
    |
    */

    'storage_path' => storage_path('app/settings'),

    /*
    |--------------------------------------------------------------------------
    | Theme
    |--------------------------------------------------------------------------
    |
    | Saving the branding/theme panel regenerates a small theme.css on the
    | branding disk. It is served from a public immutable route versioned by
    | the file mtime (same contract as the images), so a theme change swaps
    | the versioned URL and browser caches refresh themselves.
    |
    */

    'theme' => [
        'filename' => 'theme.css',
    ],

    /*
    |--------------------------------------------------------------------------
    | Branding
    |--------------------------------------------------------------------------
    |
    | The branding key holds name / sub_name / theme tokens (colors, radius,
    | density, font). Files are stored on the dedicated "branding" disk and
    | served with immutable cache headers, versioned by file mtime.
    |
    */

    'branding' => [
        'key' => 'branding',

        'disk' => env('BRANDING_DISK', 'branding'),

        // Selectable base fonts (label + CSS stack). The panel offers these
        // keys only; the generated stylesheet emits the stacks verbatim, so
        // the allowlist is also the injection guard for theme.css.
        'fonts' => [
            'arad' => [
                'label' => 'آراد',
                'stack' => '"Arad", "Vazirmatn", sans-serif',
            ],
            'vazirmatn' => [
                'label' => 'وزیرمتن',
                'stack' => '"Vazirmatn", "Arad", sans-serif',
            ],
            'doran' => [
                'label' => 'دوران',
                'stack' => '"Doran", "Vazirmatn", sans-serif',
            ],
        ],

        'logo' => [
            'filename' => 'logo',
            'allowed_types' => ['jpg', 'jpeg', 'png', 'webp', 'svg'],
            'max_size_kb' => 2048,
        ],

        'logotype' => [
            'filename' => 'logotype',
            'allowed_types' => ['jpg', 'jpeg', 'png', 'webp', 'svg'],
            'max_size_kb' => 2048,
        ],

        'favicon' => [
            'filename' => 'favicon',
            'allowed_types' => ['jpg', 'jpeg', 'png', 'webp', 'svg', 'ico'],
            'max_size_kb' => 2048,
        ],

        'og_image' => [
            'filename' => 'og_image',
            'allowed_types' => ['jpg', 'jpeg', 'png', 'webp'],
            'max_size_kb' => 2048,
        ],
    ],

];
