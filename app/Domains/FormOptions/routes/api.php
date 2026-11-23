<?php

use App\Domains\FormOptions\Controllers\FormOptionController;
use Illuminate\Support\Facades\Route;

// Public: read-only, active options for form rendering + validation hints.
Route::get('form-options', [FormOptionController::class, 'index'])
    ->name('form-options.index');
Route::get('form-options/{group}/resolve', [FormOptionController::class, 'resolve'])
    ->name('form-options.resolve');
Route::get('form-options/{group}', [FormOptionController::class, 'show'])
    ->name('form-options.show');

// Admin management
Route::middleware(['auth:sanctum', 'permission:form-options.manage'])->group(function () {
    Route::get('admin/form-options/groups', [FormOptionController::class, 'groups'])
        ->name('form-options.groups');
    Route::get('admin/form-options', [FormOptionController::class, 'adminIndex'])
        ->name('form-options.admin-index');
    Route::post('admin/form-options', [FormOptionController::class, 'store'])
        ->name('form-options.store');
    Route::put('admin/form-options/{option}', [FormOptionController::class, 'update'])
        ->name('form-options.update');
    Route::delete('admin/form-options/{option}', [FormOptionController::class, 'destroy'])
        ->name('form-options.destroy');
    Route::post('admin/form-options/{option}/toggle', [FormOptionController::class, 'toggleActive'])
        ->name('form-options.toggle');
});
