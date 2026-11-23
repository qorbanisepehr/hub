<?php

use App\Domains\Auth\Controllers\AuthController;
use App\Domains\Auth\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('login', [AuthController::class, 'login'])->name('auth.login')->middleware('throttle:auth-login');
    Route::post('login-with-password', [AuthController::class, 'loginWithPassword'])->name('auth.login-with-password')->middleware('throttle:auth-login');
    Route::post('verify-otp', [AuthController::class, 'verifyOtp'])->name('auth.verify-otp')->middleware('throttle:auth-verify-otp');

    // Public immutable avatar endpoint. The URL is versioned by the file
    // mtime so a re-upload produces a fresh URL; avatars are org-facing
    // profile data, not private content (improvement plan, A8).
    Route::get('avatar/{user}', [ProfileController::class, 'serveAvatar'])->name('auth.avatar.serve');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [AuthController::class, 'logout'])->name('auth.logout');
        Route::get('me', [AuthController::class, 'me'])->name('auth.me');
        Route::get('me/authorization', [AuthController::class, 'authorization'])->name('auth.me.authorization');

        Route::put('profile', [ProfileController::class, 'update'])->name('auth.profile.update');
        Route::post('avatar', [ProfileController::class, 'updateAvatar'])->name('auth.avatar.update');
        Route::delete('avatar', [ProfileController::class, 'destroyAvatar'])->name('auth.avatar.destroy');
        Route::post('change-password', [ProfileController::class, 'changePassword'])->name('auth.change-password');
        Route::post('switch-active-role', [ProfileController::class, 'switchActiveRole'])->name('auth.switch-active-role');
    });
});
