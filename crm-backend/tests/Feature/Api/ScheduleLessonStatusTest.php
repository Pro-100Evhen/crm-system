<?php

namespace Tests\Feature\Api;

use App\Models\Lesson;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\Support\CreatesScheduleContext;
use Tests\TestCase;

class ScheduleLessonStatusTest extends TestCase
{
    use CreatesScheduleContext;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-06-01 10:30:00');
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_future_lesson_gets_scheduled_status_on_create(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $this->postJson('/api/lessons', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T12:00:00',
            'end_time' => '2026-06-01T13:00:00',
        ])
            ->assertCreated()
            ->assertJsonPath('data.status', Lesson::STATUS_SCHEDULED)
            ->assertJsonPath('data.cancelled', false);
    }

    public function test_past_lesson_gets_completed_status_on_create(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $this->postJson('/api/lessons', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T08:00:00',
            'end_time' => '2026-06-01T09:00:00',
        ])
            ->assertCreated()
            ->assertJsonPath('data.status', Lesson::STATUS_COMPLETED);

        $this->assertSame(100, $group->fresh()->progress);
    }

    public function test_creating_lesson_updates_group_progress(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $this->postJson('/api/lessons', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T08:00:00',
            'end_time' => '2026-06-01T09:00:00',
        ])->assertCreated();

        $this->postJson('/api/lessons', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T12:00:00',
            'end_time' => '2026-06-01T13:00:00',
        ])->assertCreated();

        $this->assertSame(50, $group->fresh()->progress);
    }

    public function test_admin_cannot_create_lesson_for_pending_group(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();
        $group->update(['status' => 'pending']);

        Sanctum::actingAs($admin);

        $this->postJson('/api/lessons', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T12:00:00',
            'end_time' => '2026-06-01T13:00:00',
        ])->assertStatus(422);
    }

    public function test_admin_can_mark_lesson_cancelled_and_teacher_cannot_edit_journal(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();
        $student = StudentFactory::new()->create();
        $group->students()->attach($student->id);

        Sanctum::actingAs($admin);

        $response = $this->postJson('/api/lessons', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T12:00:00',
            'end_time' => '2026-06-01T13:00:00',
        ])->assertCreated();

        $lessonId = $response->json('data.id');

        $this->putJson("/api/lessons/{$lessonId}", [
            'cancelled' => true,
        ])
            ->assertOk()
            ->assertJsonPath('data.status', Lesson::STATUS_CANCELLED)
            ->assertJsonPath('data.cancelled', true);

        Sanctum::actingAs($teacher);

        $this->postJson("/api/teacher/lessons/{$lessonId}/attendance", [
            'records' => [
                [
                    'student_id' => $student->id,
                    'status' => 'present',
                ],
            ],
        ])->assertForbidden();
    }

    public function test_admin_can_restore_cancelled_lesson(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $lesson = Lesson::query()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T12:00:00',
            'end_time' => '2026-06-01T13:00:00',
            'status' => Lesson::STATUS_CANCELLED,
            'is_closed' => false,
        ]);

        $this->putJson("/api/lessons/{$lesson->id}", [
            'cancelled' => false,
        ])
            ->assertOk()
            ->assertJsonPath('data.status', Lesson::STATUS_SCHEDULED)
            ->assertJsonPath('data.cancelled', false);
    }
}
