<?php

use App\Domains\Settings\Controllers\BrandingController;
use Illuminate\Support\Facades\Route;

// Public immutable image endpoints. Version the URL with the file mtime so a
// re-upload produces a fresh URL and browsers never serve a stale file.
Route::get('settings/branding/logo', [BrandingController::class, 'logo'])
    ->name('settings.branding.logo');
Route::get('settings/branding/logotype', [BrandingController::class, 'logotype'])
    ->name('settings.branding.logotype');
Route::get('settings/branding/favicon', [BrandingController::class, 'favicon'])
    ->name('settings.branding.favicon');
Route::get('settings/branding/og_image', [BrandingController::class, 'ogImage'])
    ->name('settings.branding.og_image');

// Generated theme tokens (colors, radius, density, font). Immutable and
// versioned like the images; saving the theme panel swaps the version.
Route::get('settings/branding/theme', [BrandingController::class, 'theme'])
    ->name('settings.branding.theme');

// Admin management
Route::middleware(['auth:sanctum', 'permission:branding.manage'])->group(function () {
    Route::put('settings/branding', [BrandingController::class, 'update'])
        ->name('settings.branding.update');
    Route::post('settings/branding/logo', [BrandingController::class, 'uploadLogo'])
        ->name('settings.branding.logo.upload');
    Route::delete('settings/branding/logo', [BrandingController::class, 'deleteLogo'])
        ->name('settings.branding.logo.delete');
    Route::post('settings/branding/logotype', [BrandingController::class, 'uploadLogotype'])
        ->name('settings.branding.logotype.upload');
    Route::delete('settings/branding/logotype', [BrandingController::class, 'deleteLogotype'])
        ->name('settings.branding.logotype.delete');
    Route::post('settings/branding/favicon', [BrandingController::class, 'uploadFavicon'])
        ->name('settings.branding.favicon.upload');
    Route::delete('settings/branding/favicon', [BrandingController::class, 'deleteFavicon'])
        ->name('settings.branding.favicon.delete');
    Route::post('settings/branding/og_image', [BrandingController::class, 'uploadOgImage'])
        ->name('settings.branding.og_image.upload');
    Route::delete('settings/branding/og_image', [BrandingController::class, 'deleteOgImage'])
        ->name('settings.branding.og_image.delete');
});
