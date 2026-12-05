<?php

namespace Database\Factories;

use App\Models\Course;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Course>
 */
class CourseFactory extends Factory
{
    protected $model = Course::class;

    public function definition(): array
    {
        $code = strtoupper(fake()->unique()->lexify('??-###'));

        return [
            'name' => fake()->words(2, true),
            'category' => fake()->randomElement(['Мови', 'Точні науки', 'Гуманітарні']),
            'level' => fake()->randomElement(['A1', 'A2', 'B1', 'B2']),
            'code' => $code,
            'description' => fake()->optional()->sentence(),
        ];
    }

    public function archived(): static
    {
        return $this->state(fn (array $attributes) => [
            'archived_at' => now(),
        ]);
    }
}
