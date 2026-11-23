<?php

namespace Database\Factories;

use App\Domains\Employee\Models\Employee;
use Faker\Generator;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Employee>
 */
class EmployeeFactory extends Factory
{
    protected static ?string $lastPersonnelCode = null;

    /**
     * One shared fa_IR generator for the whole process. definition() used
     * to build a fresh Faker on every create(), which reset the unique()
     * tracker each time — the small fa_IR email pool then collided on the
     * employees.email unique index once every few runs. Keeping a single
     * generator makes the tracker cumulative, and mobile and id_number
     * draw through it too.
     */
    protected static ?Generator $sharedFaker = null;

    public function definition(): array
    {
        $faker = static::$sharedFaker ??= \Faker\Factory::create('fa_IR');
        $this->faker = $faker;

        $genderKey = $faker->randomElement(['male', 'female']);

        return [
            'personnel_code' => static::$lastPersonnelCode = str_pad(
                ((int) ltrim(static::$lastPersonnelCode ?? '0', '0')) + 1,
                5,
                '0',
                STR_PAD_LEFT,
            ),
            'first_name' => $faker->firstName($genderKey),
            'last_name' => $faker->lastName(),
            'gender' => $genderKey,
            'birth_date' => $faker->date('Y-m-d', '2000-01-01'),
            'id_number' => $this->generateValidIdNumber(),
            'marital_status' => $faker->randomElement(['single', 'married']),
            'email' => $faker->unique()->safeEmail(),
            'mobile' => '09'.$faker->unique()->numberBetween(100000000, 999999999),
            'employment_type' => $faker->randomElement(['official', 'contractual', 'project-based']),
            'hire_date' => $faker->date('Y-m-d', 'now'),
            'employment_status' => $faker->randomElement(['active', 'inactive']),
        ];
    }

    private function generateValidIdNumber(): string
    {
        do {
            $code = (string) static::$sharedFaker->unique()->numberBetween(100000000, 999999999);

        } while (strlen(count_chars($code, 3)) === 1);

        $sum = 0;
        for ($i = 0; $i < 9; $i++) {
            $sum += (int) $code[$i] * (10 - $i);
        }

        $remainder = $sum % 11;

        $controlDigit = $remainder < 2 ? $remainder : 11 - $remainder;

        return $code.$controlDigit;
    }
}
