<?php

use App\Domains\Authorization\Controllers\AuthorizationCheckController;
use App\Domains\Authorization\Controllers\AuthorizationExplainController;
use App\Domains\Authorization\Controllers\PermissionController;
use App\Domains\Authorization\Controllers\PermissionGroupController;
use App\Domains\Authorization\Controllers\RoleController;
use App\Domains\Authorization\Controllers\RuleBuilderMetaController;
use App\Domains\Authorization\Controllers\RulePreviewController;
use App\Domains\Authorization\Controllers\UserController;
use App\Domains\Authorization\Controllers\UserRoleController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function () {
    Route::post('authorization/explain', AuthorizationExplainController::class)
        ->name('authorization.explain')
        ->middleware('permission:role.view');
    Route::post('authorization/check', AuthorizationCheckController::class)
        ->name('authorization.check');
    Route::get('authorization/rule-builder-meta', RuleBuilderMetaController::class)
        ->name('authorization.rule-builder-meta')
        ->middleware('permission:role.view');
    Route::post('authorization/rule-preview', RulePreviewController::class)
        ->name('authorization.rule-preview')
        ->middleware('permission:role.view');
    Route::get('roles', [RoleController::class, 'index'])
        ->name('roles.index')
        ->middleware('permission:role.view');
    Route::get('roles/options', [RoleController::class, 'options'])
        ->name('roles.options')
        ->middleware('permission:role.view');
    Route::post('roles', [RoleController::class, 'store'])
        ->name('roles.store')
        ->middleware('permission:role.create');
    Route::get('roles/chart', [RoleController::class, 'chart'])
        ->name('roles.chart')
        ->middleware('permission:role.view');
    Route::get('roles/{role}', [RoleController::class, 'show'])
        ->name('roles.show')
        ->middleware('permission:role.view');
    Route::put('roles/{role}', [RoleController::class, 'update'])
        ->name('roles.update')
        ->middleware('permission:role.update');
    Route::delete('roles/{role}', [RoleController::class, 'destroy'])
        ->name('roles.destroy')
        ->middleware('permission:role.delete');
    Route::patch('roles/{role}/toggle', [RoleController::class, 'toggle'])
        ->name('roles.toggle')
        ->middleware('permission:role.update');
    Route::post('roles/batch-assign-permissions', [RoleController::class, 'batchAssignPermissions'])
        ->name('roles.batch-assign-permissions')
        ->middleware('permission:role.update');

    Route::get('permissions', [PermissionController::class, 'index'])
        ->name('permissions.index')
        ->middleware('permission:role.view');
    Route::get('permissions/search', [PermissionController::class, 'search'])
        ->name('permissions.search')
        ->middleware('permission:role.view');
    Route::get('permissions/registered', [PermissionController::class, 'registered'])
        ->name('permissions.registered')
        ->middleware('permission:role.view');
    Route::post('permissions', [PermissionController::class, 'store'])
        ->name('permissions.store')
        ->middleware('permission:role.create');
    Route::delete('permissions/{permission}', [PermissionController::class, 'destroy'])
        ->name('permissions.destroy')
        ->middleware('permission:role.delete');

    Route::get('permission-groups', [PermissionGroupController::class, 'index'])
        ->name('permission-groups.index')
        ->middleware('permission:role.view');
    Route::post('permission-groups', [PermissionGroupController::class, 'store'])
        ->name('permission-groups.store')
        ->middleware('permission:role.create');
    Route::put('permission-groups/{group}', [PermissionGroupController::class, 'update'])
        ->name('permission-groups.update')
        ->middleware('permission:role.update');
    Route::delete('permission-groups/{group}', [PermissionGroupController::class, 'destroy'])
        ->name('permission-groups.destroy')
        ->middleware('permission:role.delete');

    Route::get('users', [UserController::class, 'index'])
        ->name('users.index')
        ->middleware('permission:user.view');
    Route::get('users/options', [UserController::class, 'options'])
        ->name('users.options')
        ->middleware('permission:user.view');
    Route::post('users', [UserController::class, 'store'])
        ->name('users.store')
        ->middleware('permission:user.create');
    Route::get('users/{user}', [UserController::class, 'show'])
        ->name('users.show')
        ->middleware('permission:user.view');
    Route::get('users/{user}/authorization', [UserController::class, 'authorization'])
        ->name('users.authorization')
        ->middleware('permission:user.view');
    Route::put('users/{user}', [UserController::class, 'update'])
        ->name('users.update')
        ->middleware('permission:user.update');

    Route::get('users/{user}/roles', [UserRoleController::class, 'index'])
        ->name('users.roles.index')
        ->middleware('permission:user.view');
    Route::post('users/{user}/roles', [UserRoleController::class, 'store'])
        ->name('users.roles.store')
        ->middleware('permission:user.assign-roles');
    Route::delete('users/{user}/roles/{role}', [UserRoleController::class, 'destroy'])
        ->name('users.roles.destroy')
        ->middleware('permission:user.assign-roles');
    Route::post('users/{user}/switch-active-role', [UserRoleController::class, 'switchActive'])
        ->name('users.switch-active-role')
        ->middleware('permission:user.assign-roles');

    Route::get('roles/chart/export', [RoleController::class, 'exportChart'])
        ->name('roles.chart.export')
        ->middleware('permission:role.view');

    Route::get('roles/chart/export-fields', [RoleController::class, 'exportFields'])
        ->name('roles.chart.export-fields')
        ->middleware('permission:role.view');
});
