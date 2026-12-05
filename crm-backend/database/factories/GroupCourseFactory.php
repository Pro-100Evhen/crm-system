<?php

namespace Database\Factories;

use App\Models\Course;
use App\Models\Group;
use App\Models\GroupCourse;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<GroupCourse>
 */
class GroupCourseFactory extends Factory
{
    protected $model = GroupCourse::class;

    public function definition(): array
    {
        return [
            'group_id' => Group::factory(),
            'course_id' => Course::factory(),
            'starts_on' => null,
            'ends_on' => null,
            'archived_at' => null,
        ];
    }

    public function archived(): static
    {
        return $this->state(fn () => [
            'archived_at' => now(),
        ]);
    }
}
