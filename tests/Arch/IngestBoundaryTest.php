<?php

use Illuminate\Support\Facades\File;
use Tests\TestCase;

uses(TestCase::class);

/*
 * B14 gave the Farzin/Ingest capability its single home: the Ingest
 * domain owns the generic pipeline, the Farzin integration, the gateway
 * port, and the container wiring. These rules keep the home single — a
 * new Farzin class outside the domain, a reference to the old
 * namespaces, or wiring that drifted back into another provider should
 * fail here, not in review.
 */

test('the farzin capability lives only inside the ingest domain', function () {
    $offenders = [];

    foreach (File::allFiles(app_path()) as $file) {
        if ($file->getExtension() !== 'php') {
            continue;
        }

        $contents = File::get($file->getRealPath());

        if (str_contains($contents, 'App\\Integrations\\Farzin')
            || str_contains($contents, 'App\\Contracts\\External\\FarzinGateway')) {
            $offenders[] = $file->getRelativePathname();
        }
    }

    expect($offenders)->toBe([])
        ->and(is_dir(app_path('Integrations/Farzin')))->toBeFalse()
        ->and(is_file(app_path('Contracts/External/FarzinGateway.php')))->toBeFalse();
});

test('only the ingest provider wires the farzin capability', function () {
    $offenders = [];

    foreach (File::allFiles(app_path('Providers')) as $file) {
        if ($file->getFilename() === 'IngestServiceProvider.php') {
            continue;
        }

        if (str_contains(File::get($file->getRealPath()), 'Farzin')) {
            $offenders[] = $file->getRelativePathname();
        }
    }

    expect($offenders)->toBe([]);
});
