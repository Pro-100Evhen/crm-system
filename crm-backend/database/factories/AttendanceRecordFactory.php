<?php

namespace Database\Factories;

use App\Models\AttendanceRecord;
use App\Models\Lesson;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AttendanceRecord>
 */
class AttendanceRecordFactory extends Factory
{
    protected $model = AttendanceRecord::class;

    public function definition(): array
    {
        return [
            'lesson_id' => Lesson::factory(),
            'student_id' => StudentFactory::new(),
            'status' => fake()->randomElement(AttendanceRecord::STATUSES),
            'grade' => fake()->optional()->numberBetween(1, 12),
            'notes' => fake()->optional()->sentence(),
        ];
    }

    public function present(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => AttendanceRecord::STATUS_PRESENT,
        ]);
    }
}
