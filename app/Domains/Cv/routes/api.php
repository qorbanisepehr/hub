<?php

use App\Domains\Cv\Controllers\CvBankController;
use App\Domains\Cv\Controllers\CvController;
use App\Domains\Cv\Controllers\CvDocumentController;
use Illuminate\Support\Facades\Route;

// Public routes (no auth required)
Route::post('cv/init', [CvController::class, 'init'])
    ->name('cv.init')
    ->middleware('throttle:candidate-init');
Route::post('cv/verify-init-otp', [CvController::class, 'verifyInitOtp'])
    ->name('cv.verify-init-otp')
    ->middleware('throttle:questionnaire-otp-verify');

// OTP endpoints
Route::post('cv/pending/{uuid}/send-otp', [CvController::class, 'resendInitOtp'])
    ->name('cv.resend-init-otp')
    ->middleware('throttle:questionnaire-otp-send');
Route::post('cv/{uuid}/send-mobile-otp', [CvController::class, 'sendMobileOtp'])
    ->name('cv.send-mobile-otp')
    ->whereUuid('uuid')
    ->middleware('throttle:questionnaire-otp-send');
Route::post('cv/{uuid}/send-email-otp', [CvController::class, 'sendEmailOtp'])
    ->name('cv.send-email-otp')
    ->whereUuid('uuid')
    ->middleware('throttle:questionnaire-otp-send');
Route::post('cv/{uuid}/verify-mobile-otp', [CvController::class, 'verifyMobileOtp'])
    ->name('cv.verify-mobile-otp')
    ->whereUuid('uuid')
    ->middleware('throttle:questionnaire-otp-verify');
Route::post('cv/{uuid}/verify-email-otp', [CvController::class, 'verifyEmailOtp'])
    ->name('cv.verify-email-otp')
    ->whereUuid('uuid')
    ->middleware('throttle:questionnaire-otp-verify');

// Per-category document requirements for the CV flow (public — no sensitive
// data). Registered before the {uuid} routes so it never binds to cv/{uuid}.
Route::get('cv/document-requirements', [CvDocumentController::class, 'requirements'])
    ->name('cv.document-requirements');

// Read-only access (grant.access:cv,view)
Route::middleware('grant.access:cv,view')->group(function () {
    Route::get('cv/{uuid}', [CvController::class, 'show'])->name('cv.show')->whereUuid('uuid');
    Route::get('cv/{uuid}/documents', [CvDocumentController::class, 'index'])->name('cv.documents.index')->whereUuid('uuid');
});

// Editing access (grant.access:cv,edit)
Route::middleware('grant.access:cv,edit')->group(function () {
    Route::put('cv/{uuid}/sections/{section}', [CvController::class, 'saveSection'])->name('cv.save-section')->whereUuid('uuid');
    Route::post('cv/{uuid}/submit', [CvController::class, 'submit'])->name('cv.submit')->whereUuid('uuid');
    Route::post('cv/{uuid}/documents', [CvDocumentController::class, 'store'])
        ->name('cv.documents.store')
        ->whereUuid('uuid')
        ->middleware('throttle:document-upload');
    Route::delete('cv/{uuid}/documents/{usageId}', [CvDocumentController::class, 'destroy'])->name('cv.documents.destroy')->whereUuid('uuid');
});

// Document serving accepts an authenticated HR user, an X-Access-Token
// grant, or a session-bound grant from OTP verification (grant.serve:cv).
Route::get('cv/documents/{uuid}/serve', [CvDocumentController::class, 'serve'])
    ->name('cv.documents.serve')
    ->middleware('grant.serve:cv');

// Protected routes (HR management)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('cv/bank', [CvBankController::class, 'index'])->name('cv.bank.index')->middleware('permission:cv.view');
    Route::get('cv/bank/{cv}', [CvBankController::class, 'show'])->name('cv.bank.show')->middleware('permission:cv.view');
    // Printable CV document (PDF/Word); the uploaded-documents collection is
    // `cv/documents/...` on the public side, so no path collision here.
    Route::get('cv/bank/{cv}/document', [CvBankController::class, 'document'])
        ->name('cv.bank.document')
        ->middleware('permission:cv.view');
    Route::post('cv/{uuid}/approve', [CvController::class, 'approve'])
        ->name('cv.approve')
        ->whereUuid('uuid')
        ->middleware('permission:cv.approve');
    Route::post('cv/{uuid}/reject', [CvController::class, 'reject'])
        ->name('cv.reject')
        ->whereUuid('uuid')
        ->middleware('permission:cv.reject');
    Route::post('cv/bank/{cv}/questionnaire', [CvBankController::class, 'createQuestionnaire'])
        ->name('cv.bank.create-questionnaire')
        ->middleware('permission:cv.create-questionnaire');
});
