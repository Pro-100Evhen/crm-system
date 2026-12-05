<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ScheduleStudentAccessTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-06-15 12:00:00');
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_student_can_list_lessons_for_enrolled_group(): void
    {
        $student = StudentFactory::new()->create();
        $group = Group::factory()->active()->create();
        $otherGroup = Group::factory()->active()->create();
        $group->students()->attach($student->id, ['grade' => 80]);

        $course = Course::query()->create(['name' => 'English B1', 'code' => 'EN-B1']);

        $ownLesson = Lesson::query()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => null,
            'start_time' => '2026-06-16 10:00:00',
            'end_time' => '2026-06-16 11:00:00',
            'status' => Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ]);

        Lesson::query()->create([
            'group_id' => $otherGroup->id,
            'course_id' => $course->id,
            'teacher_id' => null,
            'start_time' => '2026-06-16 12:00:00',
            'end_time' => '2026-06-16 13:00:00',
            'status' => Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ]);

        Sanctum::actingAs($student);

        $this->getJson('/api/lessons?group_id='.$group->id.'&from=2026-06-01&to=2026-06-30')
            ->assertOk()
            ->assertJsonCount(1, 'data.lessons')
            ->assertJsonPath('data.lessons.0.id', $ownLesson->id);
    }

    public function test_student_cannot_list_lessons_for_foreign_group(): void
    {
        $student = StudentFactory::new()->create();
        $group = Group::factory()->active()->create();
        $foreignGroup = Group::factory()->active()->create();

        $course = Course::query()->create(['name' => 'German A1', 'code' => 'DE-A1']);

        Lesson::query()->create([
            'group_id' => $foreignGroup->id,
            'course_id' => $course->id,
            'teacher_id' => null,
            'start_time' => '2026-06-16 10:00:00',
            'end_time' => '2026-06-16 11:00:00',
            'status' => Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ]);

        Sanctum::actingAs($student);

        $this->getJson('/api/lessons?group_id='.$foreignGroup->id.'&from=2026-06-01&to=2026-06-30')
            ->assertOk()
            ->assertJsonCount(0, 'data.lessons');
    }

    public function test_student_can_view_single_lesson_in_enrolled_group(): void
    {
        $student = StudentFactory::new()->create();
        $group = Group::factory()->active()->create();
        $group->students()->attach($student->id, ['grade' => 80]);

        $course = Course::query()->create(['name' => 'Spanish A2', 'code' => 'ES-A2']);

        $lesson = Lesson::query()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => null,
            'start_time' => '2026-06-16 10:00:00',
            'end_time' => '2026-06-16 11:00:00',
            'status' => Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ]);

        Sanctum::actingAs($student);

        $this->getJson('/api/lessons/'.$lesson->id)
            ->assertOk()
            ->assertJsonPath('data.id', $lesson->id);
    }

    public function test_student_cannot_create_lessons(): void
    {
        $student = StudentFactory::new()->create();
        $group = Group::factory()->active()->create();
        $group->students()->attach($student->id, ['grade' => 80]);
        $course = Course::query()->create(['name' => 'French B1', 'code' => 'FR-B1']);

        Sanctum::actingAs($student);

        $this->postJson('/api/lessons', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'start_time' => '2026-06-16 10:00:00',
            'end_time' => '2026-06-16 11:00:00',
        ])->assertForbidden();
    }
}
