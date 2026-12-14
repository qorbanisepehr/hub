<?php

use App\Domains\Employee\Controllers\EmployeeController;
use App\Domains\Employee\Controllers\EmployeeDocumentController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function () {
    // Serving file bytes requires the same permission as downloading them;
    // inline previews (<img>/embed) authenticate via the session cookie.
    Route::get('employees/documents/{uuid}/serve', [EmployeeDocumentController::class, 'serve'])
        ->name('employee.documents.serve')
        ->middleware('permission:employee.documents.download');

    Route::get('employees', [EmployeeController::class, 'index'])
        ->name('employees.index')
        ->middleware('permission:employee.list');
    Route::get('employees/export/fields', [EmployeeController::class, 'exportFields'])
        ->name('employees.export-fields')
        ->middleware('permission:employee.export');
    Route::get('employees/export-template', [EmployeeController::class, 'exportTemplate'])
        ->name('employees.export-template')
        ->middleware('permission:employee.export');
    Route::get('employees/export', [EmployeeController::class, 'export'])
        ->name('employees.export')
        ->middleware('permission:employee.export');
    // The printable profile document (PDF/Word). Named `document` (singular):
    // `documents` (plural) is the uploaded-files collection — distinct paths.
    Route::get('employees/{employee}/document', [EmployeeController::class, 'document'])
        ->name('employees.document')
        ->middleware('permission:employee.view');
    Route::get('employees/document-requirements', [EmployeeDocumentController::class, 'requirements'])
        ->name('employees.document-requirements')
        ->middleware('permission:employee.list');
    Route::post('employees', [EmployeeController::class, 'store'])
        ->name('employees.store')
        ->middleware('permission:employee.create');
    Route::get('employees/{employee}', [EmployeeController::class, 'show'])
        ->name('employees.show')
        ->middleware('permission:employee.view');
    Route::put('employees/{employee}', [EmployeeController::class, 'update'])
        ->name('employees.update')
        ->middleware('permission:employee.update');
    // Section saves authorize in the controller: the section's own save
    // permission (OR semantics with employee.update) varies per section.
    Route::post('employees/{employee}/sections/{section}', [EmployeeController::class, 'saveSection'])
        ->name('employees.save-section');
    Route::post('employees/{employee}/submit', [EmployeeController::class, 'submit'])
        ->name('employees.submit')
        ->middleware('permission:employee.update');
    Route::get('employees/{employee}/documents', [EmployeeDocumentController::class, 'index'])
        ->name('employees.documents.index')
        ->middleware('permission:employee.documents.view');
    Route::get('employees/{employee}/documents/trashed', [EmployeeDocumentController::class, 'trashed'])
        ->name('employees.documents.trashed')
        ->middleware('permission:employee.documents.view');
    Route::get('employees/{employee}/documents/library', [EmployeeDocumentController::class, 'library'])
        ->name('employees.documents.library')
        ->middleware('permission:employee.documents.view')
        ->middleware('permission:employee.documents.library-select');
    Route::post('employees/{employee}/documents', [EmployeeDocumentController::class, 'store'])
        ->name('employees.documents.store')
        ->middleware('permission:employee.documents.upload')
        ->middleware('throttle:document-upload');
    Route::delete('employees/{employee}/documents/{usageId}', [EmployeeDocumentController::class, 'destroy'])
        ->name('employees.documents.destroy')
        ->middleware('permission:employee.documents.delete');
    Route::post('employees/{employee}/documents/{usageId}/replace', [EmployeeDocumentController::class, 'replace'])
        ->name('employees.documents.replace')
        ->middleware('permission:employee.documents.replace')
        ->middleware('throttle:document-upload');
    Route::post('employees/{employee}/documents/{usageId}/restore', [EmployeeDocumentController::class, 'restore'])
        ->name('employees.documents.restore')
        ->middleware('permission:employee.documents.restore');
    Route::delete('employees/{employee}/documents/{usageId}/force', [EmployeeDocumentController::class, 'forceDestroy'])
        ->name('employees.documents.force-destroy')
        ->middleware('permission:employee.documents.force-delete');
    Route::delete('employees/{employee}', [EmployeeController::class, 'destroy'])
        ->name('employees.destroy')
        ->middleware('permission:employee.delete');
});
