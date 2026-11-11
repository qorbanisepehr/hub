<?php

namespace App\Console\Commands;

use App\Domains\Settings\Enums\BrandingImageType;
use App\Domains\Settings\Support\SvgSanitizer;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

/**
 * Re-sanitize branding SVG files that were uploaded before the server-side
 * upload allowlist existed (improvement plan, phase 4 / A4). Rewrites a file
 * only when sanitization actually changes it, so already-clean files keep
 * their mtime — public URLs stay valid and caches are not busted for nothing.
 */
class SanitizeBrandingSvgCommand extends Command
{
    protected $signature = 'settings:sanitize-branding-svg
        {--dry-run : Report what would change without writing}';

    protected $description = 'Re-sanitize stored branding SVG images (logo/logotype/favicon) with the upload allowlist';

    public function handle(): int
    {
        $disk = Storage::disk((string) config('settings.branding.disk', 'branding'));
        $dryRun = (bool) $this->option('dry-run');

        $checked = 0;
        $cleaned = 0;
        $rejected = [];

        foreach (BrandingImageType::cases() as $type) {
            foreach ($disk->files() as $path) {
                if (strtolower(pathinfo($path, PATHINFO_EXTENSION)) !== 'svg'
                    || pathinfo($path, PATHINFO_FILENAME) !== $type->filename()) {
                    continue;
                }

                $checked++;
                $original = $disk->get($path);

                if ($original === null) {
                    continue;
                }

                $sanitized = SvgSanitizer::trySanitize($original);

                if ($sanitized === null) {
                    $rejected[] = $path;
                    $this->warn("REJECTED  {$path} — not valid XML or carries a DOCTYPE; re-export the file and re-upload it");

                    continue;
                }

                if ($sanitized === $original) {
                    continue;
                }

                if ($dryRun) {
                    $this->line("WOULD CLEAN  {$path}");
                    $cleaned++;

                    continue;
                }

                $disk->put($path, $sanitized);
                $this->info("CLEANED  {$path}");
                $cleaned++;
            }
        }

        $this->info("Checked {$checked} SVG file(s); ".($dryRun ? 'would clean' : 'cleaned')." {$cleaned}; rejected ".count($rejected).'.');

        return $rejected === [] ? self::SUCCESS : self::FAILURE;
    }
}
