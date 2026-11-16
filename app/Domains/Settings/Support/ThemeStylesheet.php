<?php

namespace App\Domains\Settings\Support;

/**
 * Renders the generated theme.css from the stored branding settings.
 *
 * The stylesheet defines the `--branding-*` custom properties consumed by
 * app.css (which keeps its own fallbacks for the no-stylesheet case) plus
 * the classic `--brand` variables. Values are only ever injected through
 * var()-indirection and the font stack comes from the config allowlist
 * (never the stored key), so load order versus the Vite bundle is
 * irrelevant and a tampered settings file cannot inject CSS.
 *
 * The structure is deliberately override-friendly: a future per-user theme
 * only needs a higher-specificity selector (e.g. [data-user-theme]) setting
 * the same variables — no architectural change required.
 */
class ThemeStylesheet
{
    private const COLOR_PATTERN = '/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/';

    private const RADIUS_PATTERN = '/^[0-9]*\.?[0-9]+(?:rem|px)$/';

    private const DENSITY_PATTERN = '/^(?:1[2-9]|20)px$/';

    public static function render(
        string $primaryColor,
        string $secondaryColor,
        string $radius,
        string $density,
        string $fontKey,
    ): string {
        $primaryColor = self::guard($primaryColor, self::COLOR_PATTERN, '#db7868');
        $secondaryColor = self::guard($secondaryColor, self::COLOR_PATTERN, '#1c2538');
        $radius = self::guard($radius, self::RADIUS_PATTERN, '0.2rem');
        $density = self::guard($density, self::DENSITY_PATTERN, '16px');
        $fontStack = self::fontStack($fontKey);

        return <<<CSS
        /* HrHub theme — generated from the stored branding settings; do not edit.
           A per-user theme layer can override these variables with a
           higher-specificity selector such as [data-user-theme]. */
        :root {
            --brand: {$primaryColor};
            --brand-secondary: {$secondaryColor};
            --branding-radius: {$radius};
            --branding-font: {$fontStack};
            font-size: {$density};
        }

        CSS;
    }

    /**
     * CSS font stack for the given stored font key. The stack itself always
     * comes from the config allowlist — the stored value is only a key.
     */
    public static function fontStack(string $fontKey): string
    {
        $fonts = (array) config('settings.branding.fonts', []);
        $stack = $fonts[$fontKey]['stack'] ?? $fonts['arad']['stack'] ?? null;

        if (! is_string($stack) || $stack === '') {
            return '"Arad", "Vazirmatn", sans-serif';
        }

        return $stack;
    }

    /**
     * Fall back to a safe default when a stored value does not match its
     * expected shape (hand-edited settings file, legacy data).
     */
    private static function guard(string $value, string $pattern, string $fallback): string
    {
        return preg_match($pattern, $value) === 1 ? $value : $fallback;
    }
}
