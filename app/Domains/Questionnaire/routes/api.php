<?php

use App\Domains\Questionnaire\Controllers\QuestionnaireController;
use App\Domains\Questionnaire\Controllers\QuestionnaireDocumentController;
use App\Domains\Questionnaire\Controllers\QuestionnaireManagementController;
use Illuminate\Support\Facades\Route;

// Public routes (no auth required)
Route::post('questionnaire/init', [QuestionnaireController::class, 'init'])
    ->name('questionnaire.init')
    ->middleware('throttle:candidate-init');
Route::post('questionnaire/verify-init-otp', [QuestionnaireController::class, 'verifyInitOtp'])
    ->name('questionnaire.verify-init-otp')
    ->middleware('throttle:questionnaire-otp-verify');

// OTP endpoints
Route::post('questionnaire/pending/{uuid}/send-otp', [QuestionnaireController::class, 'resendInitOtp'])
    ->name('questionnaire.resend-init-otp')
    ->middleware('throttle:questionnaire-otp-send');
Route::post('questionnaire/{uuid}/send-mobile-otp', [QuestionnaireController::class, 'sendMobileOtp'])
    ->name('questionnaire.send-mobile-otp')
    ->middleware('throttle:questionnaire-otp-send');
Route::post('questionnaire/{uuid}/send-email-otp', [QuestionnaireController::class, 'sendEmailOtp'])
    ->name('questionnaire.send-email-otp')
    ->middleware('throttle:questionnaire-otp-send');
Route::post('questionnaire/{uuid}/verify-mobile-otp', [QuestionnaireController::class, 'verifyMobileOtp'])
    ->name('questionnaire.verify-mobile-otp')
    ->middleware('throttle:questionnaire-otp-verify');
Route::post('questionnaire/{uuid}/verify-email-otp', [QuestionnaireController::class, 'verifyEmailOtp'])
    ->name('questionnaire.verify-email-otp')
    ->middleware('throttle:questionnaire-otp-verify');

// Per-category document requirements for the questionnaire flow (public —
// no sensitive data). Registered before the {uuid} routes so it never binds
// to the questionnaire show route.
Route::get('questionnaire/document-requirements', [QuestionnaireDocumentController::class, 'requirements'])
    ->name('questionnaire.document-requirements');

// Read-only access (grant.access:questionnaire,view)
Route::middleware('grant.access:questionnaire,view')->group(function () {
    Route::get('questionnaire/{uuid}', [QuestionnaireController::class, 'show'])->name('questionnaire.show');
    Route::get('questionnaire/{uuid}/documents', [QuestionnaireDocumentController::class, 'index'])->name('questionnaire.documents.index');
});

// Editing access (grant.access:questionnaire,edit)
Route::middleware('grant.access:questionnaire,edit')->group(function () {
    Route::put('questionnaire/{uuid}/sections/{section}', [QuestionnaireController::class, 'saveSection'])->name('questionnaire.save-section');
    Route::post('questionnaire/{uuid}/submit', [QuestionnaireController::class, 'submit'])->name('questionnaire.submit');
    Route::post('questionnaire/{uuid}/documents', [QuestionnaireDocumentController::class, 'store'])
        ->name('questionnaire.documents.store')
        ->middleware('throttle:document-upload');
    Route::delete('questionnaire/{uuid}/documents/{usageId}', [QuestionnaireDocumentController::class, 'destroy'])->name('questionnaire.documents.destroy');
});

// Document serving accepts an authenticated HR user, an X-Access-Token
// grant, or a session-bound grant from OTP verification (grant.serve:...).
Route::get('questionnaire/documents/{uuid}/serve', [QuestionnaireDocumentController::class, 'serve'])
    ->name('questionnaire.documents.serve')
    ->middleware('grant.serve:questionnaire');

// Protected routes (HR management)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('questionnaires', [QuestionnaireManagementController::class, 'index'])
        ->name('questionnaires.index')
        ->middleware('permission:questionnaire.view');
    Route::get('questionnaires/{questionnaire}', [QuestionnaireManagementController::class, 'show'])
        ->name('questionnaires.show')
        ->middleware('permission:questionnaire.view');
    // Printable questionnaire document (PDF/Word); the public candidate flow
    // uses the `questionnaire/...` (singular) prefix, so no path collision.
    Route::get('questionnaires/{questionnaire}/document', [QuestionnaireManagementController::class, 'document'])
        ->name('questionnaires.document')
        ->middleware('permission:questionnaire.view');
    Route::post('questionnaire/{uuid}/review', [QuestionnaireController::class, 'review'])
        ->name('questionnaire.review')
        ->middleware('permission:questionnaire.review');
    Route::post('questionnaire/{uuid}/reject', [QuestionnaireController::class, 'reject'])
        ->name('questionnaire.reject')
        ->middleware('permission:questionnaire.reject');
});
