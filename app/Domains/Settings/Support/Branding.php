<?php

namespace App\Domains\Settings\Support;

use App\Domains\Settings\Enums\BrandingImageType;
use App\Domains\Settings\Services\SettingsService;

/**
 * Read-only facade over the current branding, used by Blade templates so
 * server-rendered spots (title, preload) always reflect stored settings.
 */
class Branding
{
    public static function settings(): BrandingSettings
    {
        return app(SettingsService::class)->branding();
    }

    public static function name(): string
    {
        return self::settings()->name;
    }

    public static function subName(): string
    {
        return self::settings()->subName;
    }

    public static function logoUrl(): ?string
    {
        return self::settings()->logoUrl;
    }

    public static function logotypeUrl(): ?string
    {
        return self::settings()->logotypeUrl;
    }

    public static function logoIsSvg(): bool
    {
        return self::settings()->logoIsSvg;
    }

    public static function logotypeIsSvg(): bool
    {
        return self::settings()->logotypeIsSvg;
    }

    /**
     * Sanitized SVG markup of the uploaded logo for server-side rendering
     * (mail templates). Never part of the public SPA payload — the SPA
     * fetches the immutable file instead.
     */
    public static function logoSvg(): ?string
    {
        return app(SettingsService::class)->imageSvg(BrandingImageType::Logo);
    }

    /**
     * Sanitized SVG markup of the uploaded logotype for server-side rendering.
     */
    public static function logotypeSvg(): ?string
    {
        return app(SettingsService::class)->imageSvg(BrandingImageType::Logotype);
    }

    public static function faviconUrl(): ?string
    {
        return self::settings()->faviconUrl;
    }

    public static function ogImageUrl(): ?string
    {
        return self::settings()->ogImageUrl;
    }

    public static function primaryColor(): string
    {
        return self::settings()->primaryColor;
    }

    public static function secondaryColor(): string
    {
        return self::settings()->secondaryColor;
    }

    /**
     * Public immutable URL of the generated theme.css (versioned by mtime).
     * The Blade layout links it instead of inlining CSS variables.
     */
    public static function themeUrl(): string
    {
        return self::settings()->themeUrl;
    }

    /**
     * Full branding payload injected into the SPA as window.__BRANDING__.
     * Carries no SVG markup — only the logo_is_svg / logotype_is_svg flags;
     * the sanitized markup itself is fetched from the immutable image URL.
     *
     * @return array{name: string, sub_name: string, logo_url: string|null, logotype_url: string|null, favicon_url: string|null, og_image_url: string|null, logo_is_svg: bool, logotype_is_svg: bool, primary_color: string, secondary_color: string, radius: string, density: string, font: string, theme_url: string, version: int}
     */
    public static function data(): array
    {
        return self::settings()->toArray();
    }
}
