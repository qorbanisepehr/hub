<?php

return [
    'name' => env('CO_NAME', ''),
    'sub_name' => env('CO_SUB_NAME', ''),
    'brand_color' => env('CO_BRAND_COLOR', '#db7868'),
    'brand_secondary_color' => env('CO_BRAND_SECONDARY_COLOR', '#1c2538'),

    // Theme defaults used until an admin saves the theme panel; mirrored as
    // fallbacks by the generated theme stylesheet and app.css variables.
    'brand_radius' => env('CO_BRAND_RADIUS', '0.2rem'),
    'brand_density' => env('CO_BRAND_DENSITY', '16px'),
    'brand_font' => env('CO_BRAND_FONT', 'arad'),
];
