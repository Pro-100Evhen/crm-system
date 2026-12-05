<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\Support\CreatesScheduleContext;
use Tests\TestCase;

class TeacherWorkloadApiTest extends TestCase
{
    use CreatesScheduleContext;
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

    public function test_admin_can_fetch_workload_summary(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        $this->createLesson($group, $course, $teacher->id, '2026-06-16 10:00:00');

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/schedule/workload?period=week&from=2026-06-16')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.total_lessons', 1)
            ->assertJsonPath('data.total_hours', 1)
            ->assertJsonPath('data.teachers.0.teacher_id', $teacher->id)
            ->assertJsonPath('data.teachers.0.lessons_count', 1)
            ->assertJsonPath('data.teachers.0.hours', 1);
    }

    public function test_workload_includes_selected_teacher_count(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        $this->createLesson($group, $course, $teacher->id, '2026-06-16 10:00:00');

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/schedule/workload?period=week&from=2026-06-16&teacher_id='.$teacher->id)
            ->assertOk()
            ->assertJsonPath('data.selected_teacher.lessons_count', 1)
            ->assertJsonPath('data.selected_teacher.hours', 1);
    }

    public function test_cancelled_lesson_reduces_salary_preview(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        $this->createLesson($group, $course, $teacher->id, '2026-06-16 10:00:00');

        $cancelled = $this->createLesson($group, $course, $teacher->id, '2026-06-17 10:00:00');

        Sanctum::actingAs($admin);

        $this->putJson('/api/lessons/'.$cancelled->id, [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-17T10:00:00',
            'end_time' => '2026-06-17T11:00:00',
            'cancelled' => true,
        ])->assertOk();

        $this->getJson('/api/admin/schedule/salary-preview?teacher_id='.$teacher->id
            .'&period=week&from=2026-06-16&rate=100')
            ->assertOk()
            ->assertJsonPath('data.lessons_count', 1)
            ->assertJsonPath('data.total_salary', 100);
    }

    public function test_salary_preview_zero_without_lessons(): void
    {
        [$admin, , , $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/schedule/salary-preview?teacher_id='.$teacher->id
            .'&period=month&from=2026-06-15&rate=500')
            ->assertOk()
            ->assertJsonPath('data.lessons_count', 0)
            ->assertJsonPath('data.total_salary', 0);
    }

    public function test_salary_preview_rejects_invalid_rate(): void
    {
        [$admin, , , $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/schedule/salary-preview?teacher_id='.$teacher->id
            .'&period=week&rate=0')
            ->assertStatus(422);
    }

    public function test_teacher_cannot_access_workload_endpoints(): void
    {
        $teacher = $this->createUserWithRole('teacher');

        Sanctum::actingAs($teacher);

        $this->getJson('/api/admin/schedule/workload?period=week')
            ->assertForbidden();
    }

    private function createLesson(
        Group $group,
        Course $course,
        int $teacherId,
        string $start,
    ): Lesson {
        $startAt = Carbon::parse($start);

        return Lesson::query()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacherId,
            'start_time' => $startAt,
            'end_time' => $startAt->copy()->addHour(),
            'status' => Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ]);
    }
}
