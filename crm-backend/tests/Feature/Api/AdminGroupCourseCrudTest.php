<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\Group;
use App\Models\GroupCourse;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\Support\CreatesScheduleContext;
use Tests\TestCase;

class AdminGroupCourseCrudTest extends TestCase
{
    use CreatesScheduleContext;
    use RefreshDatabase;

    public function test_admin_can_create_list_and_show_group_course(): void
    {
        $admin = $this->createUserWithRole('admin');
        $group = Group::factory()->create();
        $course = Course::factory()->create();

        Sanctum::actingAs($admin);

        $create = $this->postJson('/api/admin/group-courses', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'starts_on' => '2026-01-01',
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.group_id', $group->id)
            ->assertJsonPath('data.course_id', $course->id)
            ->assertJsonPath('data.completion_status', GroupCourse::COMPLETION_READY_FOR_ARCHIVE);

        $id = $create->json('data.id');

        $this->getJson('/api/admin/group-courses')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->getJson("/api/admin/group-courses/{$id}")
            ->assertOk()
            ->assertJsonPath('data.starts_on', '2026-01-01');
    }

    public function test_cannot_attach_same_course_to_group_twice(): void
    {
        $admin = $this->createUserWithRole('admin');
        $groupCourse = GroupCourse::factory()->create();

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/group-courses', [
            'group_id' => $groupCourse->group_id,
            'course_id' => $groupCourse->course_id,
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['group_id']);
    }

    public function test_archive_requires_no_cancelled_and_completed_lessons(): void
    {
        $admin = $this->createUserWithRole('admin');
        $groupCourse = GroupCourse::factory()->create();
        $now = Carbon::parse('2026-06-01 12:00:00');
        Carbon::setTestNow($now);

        Lesson::factory()->create([
            'group_course_id' => $groupCourse->id,
            'group_id' => $groupCourse->group_id,
            'course_id' => $groupCourse->course_id,
            'start_time' => $now->copy()->subDays(2),
            'end_time' => $now->copy()->subDays(2)->addHour(),
            'status' => Lesson::STATUS_COMPLETED,
        ]);

        Lesson::factory()->create([
            'group_course_id' => $groupCourse->id,
            'group_id' => $groupCourse->group_id,
            'course_id' => $groupCourse->course_id,
            'start_time' => $now->copy()->addDay(),
            'end_time' => $now->copy()->addDay()->addHour(),
            'status' => Lesson::STATUS_SCHEDULED,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/group-courses/{$groupCourse->id}/archive")
            ->assertStatus(422)
            ->assertJsonValidationErrors(['group_course']);

        Carbon::setTestNow();
    }

    public function test_archive_blocked_when_cancelled_lessons_exist(): void
    {
        $admin = $this->createUserWithRole('admin');
        $groupCourse = GroupCourse::factory()->create();
        $now = Carbon::parse('2026-06-01 12:00:00');
        Carbon::setTestNow($now);

        Lesson::factory()->cancelled()->create([
            'group_course_id' => $groupCourse->id,
            'group_id' => $groupCourse->group_id,
            'course_id' => $groupCourse->course_id,
            'start_time' => $now->copy()->subDays(2),
            'end_time' => $now->copy()->subDays(2)->addHour(),
        ]);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/group-courses/{$groupCourse->id}/archive")
            ->assertStatus(422)
            ->assertJsonValidationErrors(['group_course']);

        Carbon::setTestNow();
    }

    public function test_admin_can_archive_restore_when_course_completed(): void
    {
        $admin = $this->createUserWithRole('admin');
        $groupCourse = GroupCourse::factory()->create();
        $now = Carbon::parse('2026-06-01 12:00:00');
        Carbon::setTestNow($now);

        Lesson::factory()->create([
            'group_course_id' => $groupCourse->id,
            'group_id' => $groupCourse->group_id,
            'course_id' => $groupCourse->course_id,
            'start_time' => $now->copy()->subDays(2),
            'end_time' => $now->copy()->subDays(2)->addHour(),
            'status' => Lesson::STATUS_COMPLETED,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/group-courses/{$groupCourse->id}/archive")
            ->assertOk()
            ->assertJsonPath('data.completion_status', GroupCourse::COMPLETION_ARCHIVED);

        $this->postJson("/api/admin/group-courses/{$groupCourse->id}/restore")
            ->assertOk()
            ->assertJsonPath('data.completion_status', GroupCourse::COMPLETION_READY_FOR_ARCHIVE);

        Carbon::setTestNow();
    }

    public function test_schedule_group_courses_endpoint_for_teacher(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $otherTeacher = User::factory()->create();
        $otherTeacher->assignRole('teacher');

        $myGroup = Group::factory()->create(['teacher_id' => $teacher->id]);
        $otherGroup = Group::factory()->create(['teacher_id' => $otherTeacher->id]);

        GroupCourse::factory()->create(['group_id' => $myGroup->id]);
        GroupCourse::factory()->create(['group_id' => $otherGroup->id]);

        Sanctum::actingAs($teacher);

        $this->getJson('/api/group-courses')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_lesson_create_requires_group_course_binding(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $this->postJson('/api/lessons', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => now()->addDay()->toIso8601String(),
            'end_time' => now()->addDay()->addHour()->toIso8601String(),
        ])
            ->assertCreated()
            ->assertJsonPath('data.group_course_id', GroupCourse::query()->value('id'));

        $otherCourse = Course::factory()->create();

        $this->postJson('/api/lessons', [
            'group_id' => $group->id,
            'course_id' => $otherCourse->id,
            'teacher_id' => $teacher->id,
            'start_time' => now()->addDays(2)->toIso8601String(),
            'end_time' => now()->addDays(2)->addHour()->toIso8601String(),
        ])
            ->assertStatus(422);
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->assignRole($roleName);

        return $user;
    }
}
