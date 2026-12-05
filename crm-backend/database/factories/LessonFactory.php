<?php

namespace Database\Factories;

use App\Models\Course;
use App\Models\Group;
use App\Models\GroupCourse;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Carbon;

/**
 * @extends Factory<Lesson>
 */
class LessonFactory extends Factory
{
    protected $model = Lesson::class;

    public function definition(): array
    {
        $start = Carbon::parse(fake()->dateTimeBetween('-1 month', '+1 month'))
            ->startOfHour();

        return [
            'group_id' => Group::factory(),
            'course_id' => Course::factory(),
            'teacher_id' => User::factory(),
            'start_time' => $start,
            'end_time' => $start->copy()->addHour(),
            'status' => Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ];
    }

    public function configure(): static
    {
        return $this->afterMaking(function (Lesson $lesson): void {
            if ($lesson->group_course_id !== null) {
                return;
            }

            $groupCourse = GroupCourse::query()->firstOrCreate([
                'group_id' => $lesson->group_id,
                'course_id' => $lesson->course_id,
            ]);

            $lesson->group_course_id = $groupCourse->id;
        });
    }

    public function completed(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => Lesson::STATUS_COMPLETED,
        ]);
    }

    public function cancelled(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => Lesson::STATUS_CANCELLED,
        ]);
    }
}
