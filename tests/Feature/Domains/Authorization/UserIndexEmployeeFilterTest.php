<?php

use App\Domains\Employee\Models\Employee;
use App\Models\User;

/*
|--------------------------------------------------------------------------
| B15 regression — user list has_employee filter
|--------------------------------------------------------------------------
|
| has_employee=true used to be a silent no-op: only the false branch
| applied a filter, so "users WITH an employee" returned every user.
| Both directions filter now.
|
*/

describe('GET /api/users has_employee filter', function () {
    it('returns only users bound to an employee when has_employee=true', function () {
        $withEmployee = User::factory()->create();
        Employee::factory()->create(['user_id' => $withEmployee->id]);
        User::factory()->create();

        $caller = createUserWithPermissions(['user.view']);

        $response = $this->actingAs($caller)
            ->getJson('/api/users?has_employee=true')
            ->assertOk();

        $ids = collect($response->json('data'))->pluck('id')->all();

        // Only the employee-bound user — not the caller, not the plain one.
        expect($ids)->toBe([$withEmployee->id]);
    });

    it('returns only users without an employee when has_employee=false', function () {
        $withEmployee = User::factory()->create();
        Employee::factory()->create(['user_id' => $withEmployee->id]);
        $plain = User::factory()->create();

        $caller = createUserWithPermissions(['user.view']);

        $response = $this->actingAs($caller)
            ->getJson('/api/users?has_employee=false')
            ->assertOk();

        $ids = collect($response->json('data'))->pluck('id')->all();

        // The caller and the plain user, never the employee-bound one.
        expect($ids)->toContain($caller->id)
            ->and($ids)->toContain($plain->id)
            ->and($ids)->not->toContain($withEmployee->id)
            ->and(count($ids))->toBe(2);
    });

    it('returns everyone when the filter is absent', function () {
        $withEmployee = User::factory()->create();
        Employee::factory()->create(['user_id' => $withEmployee->id]);
        User::factory()->create();

        $caller = createUserWithPermissions(['user.view']);

        $response = $this->actingAs($caller)
            ->getJson('/api/users')
            ->assertOk();

        expect(count($response->json('data')))->toBe(3);
    });
});
