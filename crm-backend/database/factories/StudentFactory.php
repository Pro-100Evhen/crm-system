<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<User>
 */
class StudentFactory extends Factory
{
    protected $model = User::class;

    public function definition(): array
    {
        return [
            'name' => $this->faker->name(),
            'email' => $this->faker->unique()->safeEmail(),
            'password' => 'password',
            'phone' => $this->faker->optional()->phoneNumber(),
            'status' => User::STATUS_ACTIVE,
            'is_password_reset_required' => false,
            'additional_info' => $this->faker->optional()->sentence(),
            'social_media' => [
                'instagram' => 'https://instagram.com/'.$this->faker->userName(),
                'telegram' => '@'.$this->faker->userName(),
            ],
            'tuition_fee' => $this->faker->numberBetween(5000, 20000),
            'created_at' => $this->faker->dateTimeBetween('-6 months', 'now'),
            'updated_at' => now(),
        ];
    }

    public function configure(): static
    {
        return $this->afterCreating(function (User $user): void {
            if (! $user->hasRole('student')) {
                $user->assignRole('student');
            }
        });
    }
}
