<?php

namespace Tests\Feature\Api;

use App\Models\AttendanceRecord;
use App\Models\Course;
use App\Models\Group;
use App\Models\GroupCourse;
use App\Models\Lesson;
use App\Models\User;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class StudentDashboardControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_can_fetch_dashboard_with_current_group_course(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => Group::STATUS_ACTIVE,
            'max_students' => 10,
            'progress' => 35,
        ]);

        $student = StudentFactory::new()->create();
        $group->students()->attach($student->id);

        $course = Course::factory()->create([
            'name' => 'Python Basics',
            'code' => 'PY-1',
        ]);

        $groupCourse = GroupCourse::factory()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
        ]);

        Lesson::factory()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'group_course_id' => $groupCourse->id,
            'teacher_id' => $teacher->id,
            'start_time' => now()->subDays(2),
            'end_time' => now()->subDays(2)->addHour(),
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => false,
        ]);

        Lesson::factory()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'group_course_id' => $groupCourse->id,
            'teacher_id' => $teacher->id,
            'start_time' => now()->addDay(),
            'end_time' => now()->addDay()->addHour(),
            'status' => Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ]);

        Sanctum::actingAs($student);

        $this->getJson("/api/student/{$student->id}/dashboard")
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.current_group.id', $group->id)
            ->assertJsonPath('data.current_group_course.id', $groupCourse->id)
            ->assertJsonPath('data.current_group_course.course.name', 'Python Basics')
            ->assertJsonPath('data.current_group_course.lessons_count', 2)
            ->assertJsonPath('data.current_group_course.lessons_completed_count', 1)
            ->assertJsonPath('data.current_group_course.completion_status', GroupCourse::COMPLETION_IN_PROGRESS);
    }

    public function test_student_dashboard_includes_attendance_history_for_current_group(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $student = StudentFactory::new()->create();
        $group->students()->attach($student->id);

        $course = Course::factory()->create();
        $groupCourse = GroupCourse::factory()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
        ]);

        $lesson = Lesson::factory()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'group_course_id' => $groupCourse->id,
            'teacher_id' => $teacher->id,
            'start_time' => now()->subDay(),
            'end_time' => now()->subDay()->addHour(),
            'lesson_number' => 3,
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => false,
        ]);

        AttendanceRecord::factory()->present()->create([
            'lesson_id' => $lesson->id,
            'student_id' => $student->id,
        ]);

        Sanctum::actingAs($student);

        $this->getJson("/api/student/{$student->id}/dashboard")
            ->assertOk()
            ->assertJsonCount(1, 'data.attendance_history')
            ->assertJsonPath('data.attendance_history.0.lesson_id', $lesson->id)
            ->assertJsonPath('data.attendance_history.0.lesson_title', 'Заняття 3')
            ->assertJsonPath('data.attendance_history.0.status', AttendanceRecord::STATUS_PRESENT);
    }

    public function test_student_cannot_fetch_another_students_dashboard(): void
    {
        $student = StudentFactory::new()->create();
        $otherStudent = StudentFactory::new()->create();

        Sanctum::actingAs($student);

        $this->getJson("/api/student/{$otherStudent->id}/dashboard")
            ->assertForbidden();
    }

    public function test_dashboard_returns_empty_attendance_history_when_student_has_no_group(): void
    {
        $student = StudentFactory::new()->create();

        Sanctum::actingAs($student);

        $this->getJson("/api/student/{$student->id}/dashboard")
            ->assertOk()
            ->assertJsonPath('data.attendance_history', []);
    }

    public function test_dashboard_returns_null_group_course_when_student_has_no_group(): void
    {
        $student = StudentFactory::new()->create();

        Sanctum::actingAs($student);

        $this->getJson("/api/student/{$student->id}/dashboard")
            ->assertOk()
            ->assertJsonPath('data.current_group', null)
            ->assertJsonPath('data.current_group_course', null);
    }

    public function test_dashboard_skips_archived_group_courses(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $student = StudentFactory::new()->create();
        $group->students()->attach($student->id);

        $archivedCourse = Course::factory()->create(['name' => 'Archived Course']);
        GroupCourse::factory()->archived()->create([
            'group_id' => $group->id,
            'course_id' => $archivedCourse->id,
        ]);

        $activeCourse = Course::factory()->create(['name' => 'Active Course']);
        $activeGroupCourse = GroupCourse::factory()->create([
            'group_id' => $group->id,
            'course_id' => $activeCourse->id,
        ]);

        Sanctum::actingAs($student);

        $this->getJson("/api/student/{$student->id}/dashboard")
            ->assertOk()
            ->assertJsonPath('data.current_group_course.id', $activeGroupCourse->id)
            ->assertJsonPath('data.current_group_course.course.name', 'Active Course');
    }

    public function test_admin_lifecycle_endpoint_includes_current_group_course(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $student = StudentFactory::new()->create();
        $group->students()->attach($student->id);

        $course = Course::factory()->create(['name' => 'English A1']);
        GroupCourse::factory()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
        ]);

        Sanctum::actingAs($admin);

        $this->getJson("/api/students/{$student->id}/lifecycle")
            ->assertOk()
            ->assertJsonPath('data.current_group_course.course.name', 'English A1');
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
