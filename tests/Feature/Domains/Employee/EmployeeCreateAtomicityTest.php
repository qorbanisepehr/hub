<?php

use App\Domains\Employee\Models\Employee;
use App\Domains\Employee\Services\EmployeeService;
use Illuminate\Validation\ValidationException;

/**
 * EmployeeService::create writes the employee and every posted section in one
 * transaction, so a section that fails validation mid-creation cannot leave a
 * half-sectioned employee behind (the persister's chunk transaction relies on
 * the same atomicity when it writes import rows through this path).
 */
describe('employee creation atomicity', function () {
    it('rolls the whole employee back when a section fails to save', function () {
        $existing = Employee::factory()->create();

        $base = Employee::factory()->make()->toArray();
        $base['personnel_code'] = '99999';

        try {
            app(EmployeeService::class)->create($base, [
                'employment' => [
                    // Claims the other employee's personnel code: the unique
                    // assert throws inside the transaction.
                    'personnel_code' => $existing->personnel_code,
                ],
            ]);
            $this->fail('The duplicate personnel code should have aborted the creation.');
        } catch (ValidationException) {
            // The expected failure path.
        }

        expect(Employee::count())->toBe(1)
            ->and(Employee::where('personnel_code', '99999')->exists())->toBeFalse();
    });

    it('keeps the employee and its sections together on success', function () {
        $base = Employee::factory()->make()->toArray();

        $employee = app(EmployeeService::class)->create($base, [
            'employment' => [
                'personnel_code' => $base['personnel_code'],
                'employment_type' => 'official',
            ],
        ]);

        expect($employee->exists)->toBeTrue()
            ->and($employee->employment_type)->toBe('official');
    });
});
