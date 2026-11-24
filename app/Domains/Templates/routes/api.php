<?php

use App\Domains\Templates\Controllers\FileTemplateController;
use Illuminate\Support\Facades\Route;

/*
 * THE TEMPLATE LIBRARY — the multi-domain file templates documents are
 * exported with.
 *
 * The library's own endpoints, moved out of the board-meeting domain that
 * used to host them (review B8): the rows it serves are addressed by a
 * domain key the caller states, and the storage, inspector and fillers
 * behind it are domain-neutral. The two authoring endpoints that ARE of a
 * single domain — the board-meeting fields cheat sheet and the preview
 * that fills a template with a real meeting — stayed in
 * app/Domains/BoardMeeting/routes/api.php, under the same `templates/`
 * prefix and the same `templates.*` names, so the address never splits
 * even though the ownership did.
 *
 * Declared before the domains that consume the library so a template
 * route can never be captured by a consuming domain's parameter.
 */
Route::middleware('auth:sanctum')->group(function (): void {
    Route::prefix('templates')->group(function (): void {
        Route::get('/', [FileTemplateController::class, 'index'])
            ->name('templates.index')
            ->middleware('permission:export-template.view');

        Route::post('/', [FileTemplateController::class, 'store'])
            ->name('templates.store')
            ->middleware('permission:export-template.manage');

        // The raw bytes of a template's file, for the download-edit-replace
        // loop. GET because it is a pure read; no record is filled into the
        // bytes, so it asks for template management alone.
        Route::get('{slug}/file', [FileTemplateController::class, 'download'])
            ->name('templates.download')
            ->middleware('permission:export-template.manage')
            ->where('slug', '[A-Za-z0-9][A-Za-z0-9._-]*');

        // The replacement of a template's FILE. A POST rather than the PUT the
        // review suggested: PHP does not populate `$_FILES` for a PUT multipart
        // request, and a replacement that works only in tests is worse than no
        // endpoint. The slug, name, format and default flag stay; only the bytes
        // and the size/mime that describe them change.
        Route::post('{slug}/file', [FileTemplateController::class, 'replace'])
            ->name('templates.replace')
            ->middleware('permission:export-template.manage')
            ->where('slug', '[A-Za-z0-9][A-Za-z0-9._-]*');

        Route::put('{slug}', [FileTemplateController::class, 'update'])
            ->name('templates.update')
            ->middleware('permission:export-template.manage')
            ->where('slug', '[A-Za-z0-9][A-Za-z0-9._-]*');

        Route::delete('{slug}', [FileTemplateController::class, 'destroy'])
            ->name('templates.destroy')
            ->middleware('permission:export-template.manage')
            ->where('slug', '[A-Za-z0-9][A-Za-z0-9._-]*');
    });
});
