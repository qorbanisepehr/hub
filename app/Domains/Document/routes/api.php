<?php

use App\Domains\Document\Controllers\DocumentCategoryController;
use App\Domains\Document\Controllers\DocumentController;
use Illuminate\Support\Facades\Route;

// Public routes (no auth required)
Route::get('document-categories', [DocumentCategoryController::class, 'index'])
    ->name('document-categories.index');

// Auth-protected routes
Route::middleware('auth:sanctum')->group(function () {
    Route::post('document-categories', [DocumentCategoryController::class, 'store'])
        ->name('document-categories.store')
        ->middleware('permission:document-category.manage');
    Route::get('document-categories/{document_category}', [DocumentCategoryController::class, 'show'])
        ->name('document-categories.show')
        ->middleware('permission:document-category.view');
    Route::put('document-categories/{document_category}', [DocumentCategoryController::class, 'update'])
        ->name('document-categories.update')
        ->middleware('permission:document-category.manage');
    Route::delete('document-categories/{document_category}', [DocumentCategoryController::class, 'destroy'])
        ->name('document-categories.destroy')
        ->middleware('permission:document-category.manage');

    Route::get('documents', [DocumentController::class, 'index'])
        ->name('documents.index')
        ->middleware('permission:employee.documents.view');
    Route::post('documents', [DocumentController::class, 'store'])
        ->name('documents.store')
        ->middleware('permission:employee.documents.upload');

    Route::get('documents/trash', [DocumentController::class, 'trashed'])
        ->name('documents.trash')
        ->middleware('permission:employee.documents.view');

    Route::post('documents/from-library', [DocumentController::class, 'storeFromLibrary'])
        ->name('documents.store-from-library')
        ->middleware('permission:employee.documents.library-select');
    Route::get('documents/{document}', [DocumentController::class, 'show'])
        ->name('documents.show')
        ->middleware('permission:employee.documents.view');
    Route::delete('documents/{document}', [DocumentController::class, 'destroy'])
        ->name('documents.destroy')
        ->middleware('permission:employee.documents.delete');

    Route::delete('documents/{document}/force', [DocumentController::class, 'forceDestroy'])
        ->name('documents.force-destroy')
        ->middleware('permission:employee.documents.force-delete');
    Route::post('documents/{document}/restore', [DocumentController::class, 'restore'])
        ->name('documents.restore')
        ->middleware('permission:employee.documents.restore');

    Route::post('documents/zip', [DocumentController::class, 'zip'])
        ->name('documents.zip')
        ->middleware('permission:employee.documents.download');

    Route::get('documents/{document}/download', [DocumentController::class, 'download'])
        ->name('documents.download')
        ->middleware('permission:employee.documents.download');
    Route::get('documents/{document}/serve', [DocumentController::class, 'serve'])
        ->name('documents.serve')
        ->middleware('permission:employee.documents.download');
});
