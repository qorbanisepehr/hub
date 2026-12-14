<?php

namespace App\Domains\Settings\Services;

use App\Domains\Settings\Enums\BrandingImageType;
use App\Domains\Settings\Events\BrandingImageDeleted;
use App\Domains\Settings\Events\BrandingImageUploaded;
use App\Domains\Settings\Events\BrandingUpdated;
use App\Domains\Settings\Repositories\SettingsRepositoryInterface;
use App\Domains\Settings\Support\BrandingSettings;
use App\Domains\Settings\Support\SvgSanitizer;
use App\Domains\Settings\Support\ThemeStylesheet;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SettingsService
{
    private ?BrandingSettings $brandingCache = null;

    public function __construct(
        private readonly SettingsRepositoryInterface $repository,
    ) {}

    /**
     * Current branding, memoized for the duration of the request.
     */
    public function branding(): BrandingSettings
    {
        return $this->brandingCache ??= $this->buildBranding();
    }

    /**
     * Persist brand name / sub-name / theme tokens over the stored settings.
     * The generated theme.css is refreshed lazily by the next branding()
     * build, which rewrites the file only when its content actually changes.
     *
     * @param  array{name?: string, sub_name?: string, primary_color?: ?string, secondary_color?: ?string, radius?: ?string, density?: ?string, font?: ?string}  $data
     */
    public function updateBranding(array $data): BrandingSettings
    {
        $key = $this->brandingKey();
        $stored = $this->repository->get($key);
        $old = [];

        foreach (['name', 'sub_name', 'primary_color', 'secondary_color', 'radius', 'density', 'font'] as $field) {
            if (array_key_exists($field, $data)) {
                $old[$field] = $stored[$field] ?? null;
                $stored[$field] = $data[$field];
            }
        }

        $this->repository->set($key, $stored);

        event(new BrandingUpdated($old, $data));

        return $this->brandingCache = $this->buildBranding();
    }

    /**
     * Store the given image as the current logo/logotype, replacing any
     * previously uploaded file of the same kind. SVG uploads are sanitized
     * server-side (allowlist) before they touch the disk, so only markup we
     * can vouch for is ever stored, served, or inlined by the SPA.
     */
    public function uploadImage(BrandingImageType $type, UploadedFile $file): BrandingSettings
    {
        $disk = $this->disk();
        $filename = $type->filename();
        $extension = mb_strtolower($file->getClientOriginalExtension());
        $target = $filename.'.'.$extension;

        $this->deleteImageFiles($disk, $filename);

        if ($extension === 'svg') {
            $disk->put($target, SvgSanitizer::sanitize($file->getContent()));
        } else {
            $disk->putFileAs('', $file, $target);
        }

        event(new BrandingImageUploaded($type, $target));

        return $this->brandingCache = $this->buildBranding();
    }

    /**
     * Remove the uploaded logo/logotype so the generic SVG is used again.
     */
    public function deleteImage(BrandingImageType $type): BrandingSettings
    {
        $this->deleteImageFiles($this->disk(), $type->filename());

        event(new BrandingImageDeleted($type));

        return $this->brandingCache = $this->buildBranding();
    }

    /**
     * Serve the logo/logotype with immutable caching. Callers version the URL
     * with the file mtime, so a re-upload produces a fresh URL.
     */
    public function serveImage(BrandingImageType $type): StreamedResponse
    {
        $file = $this->findImageFile($type);

        if ($file === null) {
            abort(404);
        }

        return $this->disk()->response($file, null, [
            'Cache-Control' => 'public, max-age=31536000, immutable',
        ]);
    }

    /**
     * Sanitized SVG markup of the uploaded image for server-side rendering
     * (mail templates). The stored file is already sanitized at upload time;
     * the extra pass covers files stored before that gate existed. Null for
     * raster uploads, missing files, or markup that cannot be salvaged.
     *
     * Server-side rendering only — never part of the public SPA payload.
     */
    public function imageSvg(BrandingImageType $type): ?string
    {
        $file = $this->findImageFile($type);

        if ($file === null || strtolower(pathinfo($file, PATHINFO_EXTENSION)) !== 'svg') {
            return null;
        }

        return SvgSanitizer::trySanitize((string) $this->disk()->get($file));
    }

    /**
     * Serve the generated theme stylesheet with immutable caching. The URL
     * is versioned with the file mtime, so a theme change produces a fresh
     * URL and browsers never serve a stale stylesheet.
     */
    public function serveTheme(): StreamedResponse
    {
        $this->ensureThemeFile();

        $file = $this->themeFile();

        if (! $this->disk()->exists($file)) {
            abort(404);
        }

        return $this->disk()->response($file, null, [
            'Cache-Control' => 'public, max-age=31536000, immutable',
            'Content-Type' => 'text/css; charset=utf-8',
        ]);
    }

    /**
     * Clear the memoized branding so the next call reads from the source of truth.
     */
    public function flush(): void
    {
        $this->brandingCache = null;
        $this->repository->flush();
    }

    private function buildBranding(): BrandingSettings
    {
        $stored = $this->repository->get($this->brandingKey());

        $name = (string) ($stored['name'] ?? config('company.name', ''));
        $subName = (string) ($stored['sub_name'] ?? config('company.sub_name', ''));

        $primaryColor = (string) ($stored['primary_color'] ?? config('company.brand_color', '#db7868'));
        $secondaryColor = (string) ($stored['secondary_color'] ?? config('company.brand_secondary_color', '#1c2538'));
        $radius = (string) ($stored['radius'] ?? config('company.brand_radius', '0.2rem'));
        $density = (string) ($stored['density'] ?? config('company.brand_density', '16px'));
        $font = (string) ($stored['font'] ?? config('company.brand_font', 'arad'));

        $logoFile = $this->findImageFile(BrandingImageType::Logo);
        $logotypeFile = $this->findImageFile(BrandingImageType::Logotype);
        $faviconFile = $this->findImageFile(BrandingImageType::Favicon);
        $ogImageFile = $this->findImageFile(BrandingImageType::OgImage);

        $themeVersion = $this->ensureThemeFile();

        $version = max(
            $this->repository->lastModified($this->brandingKey()),
            $this->imageModifiedAt($logoFile),
            $this->imageModifiedAt($logotypeFile),
            $this->imageModifiedAt($faviconFile),
            $this->imageModifiedAt($ogImageFile),
        );

        return new BrandingSettings(
            name: $name,
            subName: $subName,
            logoUrl: $this->imageUrl(BrandingImageType::Logo, $logoFile),
            logotypeUrl: $this->imageUrl(BrandingImageType::Logotype, $logotypeFile),
            faviconUrl: $this->imageUrl(BrandingImageType::Favicon, $faviconFile),
            ogImageUrl: $this->imageUrl(BrandingImageType::OgImage, $ogImageFile),
            logoIsSvg: $this->isSvgFile($logoFile),
            logotypeIsSvg: $this->isSvgFile($logotypeFile),
            primaryColor: $primaryColor,
            secondaryColor: $secondaryColor,
            radius: $radius,
            density: $density,
            font: $font,
            themeUrl: route('settings.branding.theme', ['v' => $themeVersion]),
            version: $version,
        );
    }

    private function brandingKey(): string
    {
        return (string) config('settings.branding.key', 'branding');
    }

    private function themeFile(): string
    {
        return (string) config('settings.theme.filename', 'theme.css');
    }

    /**
     * Make sure the on-disk theme.css matches the stored settings and return
     * its content-hash version token (the URL version). The file is
     * rewritten only when the rendered content differs, and the hash keys
     * off the content itself — so the URL changes exactly when the theme
     * changes (mtime would miss same-second saves) and stays byte-stable
     * otherwise. Missing or stale files (fresh install, manual deletion,
     * hand edits) self-heal on the next read.
     */
    private function ensureThemeFile(): string
    {
        $disk = $this->disk();
        $file = $this->themeFile();
        $rendered = $this->renderCurrentTheme();

        if ($disk->get($file) !== $rendered) {
            // Write through a temp file + rename so a concurrent read never
            // observes a half-written stylesheet.
            $disk->put($file.'.tmp', $rendered);
            $disk->move($file.'.tmp', $file);
        }

        return substr(md5($rendered), 0, 10);
    }

    private function renderCurrentTheme(): string
    {
        $stored = $this->repository->get($this->brandingKey());

        return ThemeStylesheet::render(
            (string) ($stored['primary_color'] ?? config('company.brand_color', '#db7868')),
            (string) ($stored['secondary_color'] ?? config('company.brand_secondary_color', '#1c2538')),
            (string) ($stored['radius'] ?? config('company.brand_radius', '0.2rem')),
            (string) ($stored['density'] ?? config('company.brand_density', '16px')),
            (string) ($stored['font'] ?? config('company.brand_font', 'arad')),
        );
    }

    private function disk(): FilesystemAdapter
    {
        return Storage::disk((string) config('settings.branding.disk', 'branding'));
    }

    /**
     * Path of the currently uploaded image for the given type, or null when
     * none exists (the generic SVG default applies).
     */
    private function findImageFile(BrandingImageType $type): ?string
    {
        $filename = $type->filename();

        foreach ($this->disk()->files() as $path) {
            if (pathinfo($path, PATHINFO_FILENAME) === $filename) {
                return $path;
            }
        }

        return null;
    }

    private function imageModifiedAt(?string $path): int
    {
        return $path === null ? 0 : (int) $this->disk()->lastModified($path);
    }

    /**
     * Whether the uploaded image of this kind is an SVG. The public payload
     * carries only this flag — the (sanitized) markup itself is fetched by
     * the SPA from the immutable versioned URL, never inlined in the HTML.
     */
    private function isSvgFile(?string $path): bool
    {
        return $path !== null && strtolower(pathinfo($path, PATHINFO_EXTENSION)) === 'svg';
    }

    private function imageUrl(BrandingImageType $type, ?string $path): ?string
    {
        if ($path === null) {
            return null;
        }

        return route($type->routeName(), ['v' => $this->imageModifiedAt($path)]);
    }

    /**
     * @param  Filesystem  $disk
     */
    private function deleteImageFiles($disk, string $filename): void
    {
        foreach ($disk->files() as $path) {
            if (pathinfo($path, PATHINFO_FILENAME) === $filename) {
                $disk->delete($path);
            }
        }
    }
}
