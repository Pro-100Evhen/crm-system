<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ScheduleTeacherFilterTest extends TestCase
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

    public function test_admin_lessons_filter_by_effective_teacher_from_group(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $otherTeacher = $this->createUserWithRole('teacher');

        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $otherGroup = Group::factory()->create(['teacher_id' => $otherTeacher->id]);

        $course = Course::query()->create(['name' => 'Eng', 'code' => 'EN-1']);

        $match = Lesson::query()->create([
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
            'teacher_id' => $otherTeacher->id,
            'start_time' => '2026-06-16 12:00:00',
            'end_time' => '2026-06-16 13:00:00',
            'status' => Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/lessons?teacher_id='.$teacher->id.'&from=2026-06-01&to=2026-06-30')
            ->assertOk()
            ->assertJsonCount(1, 'data.lessons')
            ->assertJsonPath('data.lessons.0.id', $match->id);
    }

    public function test_manager_can_list_all_lessons(): void
    {
        $manager = $this->createUserWithRole('manager');
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::query()->create(['name' => 'Spanish B1', 'code' => 'ES-B1']);

        $lesson = Lesson::query()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-16 10:00:00',
            'end_time' => '2026-06-16 11:00:00',
            'status' => Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ]);

        Sanctum::actingAs($manager);

        $this->getJson('/api/lessons?from=2026-06-01&to=2026-06-30')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(1, 'data.lessons')
            ->assertJsonPath('data.lessons.0.id', $lesson->id);
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'manager', 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->assignRole($roleName);

        return $user;
    }
}
