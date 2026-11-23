<?php

use App\Domains\Import\Controllers\ImportController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function () {
    Route::get('imports/entities', [ImportController::class, 'entities'])
        ->name('imports.entities')
        ->middleware('permission:employee.import');
    Route::get('imports/{entity}/template', [ImportController::class, 'template'])
        ->name('imports.template')
        ->middleware('permission:employee.import');
    // The entity name is validated by the registry (unknown → 404/422);
    // the permission evolves with the definitions each user may touch.
    Route::post('imports/{entity}/dry-run', [ImportController::class, 'dryRun'])
        ->name('imports.dry-run')
        ->middleware('permission:employee.import');
    Route::post('imports/{entity}/confirm', [ImportController::class, 'confirm'])
        ->name('imports.confirm')
        ->middleware('permission:employee.import');
    // The document-bundle arm: a bulk of scanned files resolved by the
    // user's filename pattern (same dry-run → confirm → report shape).
    Route::post('imports/{entity}/documents/dry-run', [ImportController::class, 'documentDryRun'])
        ->name('imports.documents.dry-run')
        ->middleware('permission:employee.import');
    Route::post('imports/{entity}/documents/confirm', [ImportController::class, 'documentConfirm'])
        ->name('imports.documents.confirm')
        ->middleware('permission:employee.import');
});
