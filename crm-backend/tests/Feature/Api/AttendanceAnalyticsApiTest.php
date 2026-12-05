<?php

namespace Tests\Feature\Api;

use App\Models\AttendanceRecord;
use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use Carbon\Carbon;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AttendanceAnalyticsApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_fetch_attendance_analytics(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $course = Course::factory()->create();
        $student = StudentFactory::new()->create();
        $group->students()->attach($student->id, ['membership_status' => 'active']);

        $lesson = Lesson::factory()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => now()->subDays(2),
            'end_time' => now()->subDays(2)->addHour(),
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => false,
        ]);

        AttendanceRecord::create([
            'lesson_id' => $lesson->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_PRESENT,
        ]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/analytics/attendance?period=month')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonStructure([
                'data' => [
                    'period',
                    'from',
                    'to',
                    'filters',
                    'summary' => [
                        'rate',
                        'attended',
                        'total',
                        'present',
                        'late',
                        'absent',
                        'excused',
                        'previous_rate',
                        'change_percent',
                        'incomplete_journals',
                    ],
                    'series',
                    'alerts' => [
                        'consecutive_absent',
                        'late_today',
                        'consecutive_late',
                        'systematic_late',
                    ],
                    'thresholds',
                    'breakdown' => [
                        'groups',
                    ],
                ],
            ])
            ->assertJsonPath('data.summary.rate', 100);
    }

    public function test_custom_period_requires_from_and_to(): void
    {
        $admin = $this->createUserWithRole('admin');
        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/analytics/attendance?period=custom')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['from', 'to']);
    }

    public function test_custom_period_rejects_from_after_to(): void
    {
        $admin = $this->createUserWithRole('admin');
        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/analytics/attendance?period=custom&from=2026-06-10&to=2026-06-01')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['to']);
    }

    public function test_teacher_cannot_fetch_attendance_analytics(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        Sanctum::actingAs($teacher);

        $this->getJson('/api/admin/analytics/attendance?period=month')->assertForbidden();
    }

    public function test_group_filter_is_applied(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        $groupA = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $groupB = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $course = Course::factory()->create();
        $student = StudentFactory::new()->create();

        $lessonA = Lesson::factory()->create([
            'group_id' => $groupA->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => now()->subDays(2),
            'end_time' => now()->subDays(2)->addHour(),
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => false,
        ]);

        $lessonB = Lesson::factory()->create([
            'group_id' => $groupB->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => now()->subDays(2),
            'end_time' => now()->subDays(2)->addHour(),
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => false,
        ]);

        AttendanceRecord::create([
            'lesson_id' => $lessonA->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_PRESENT,
        ]);
        AttendanceRecord::create([
            'lesson_id' => $lessonB->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_ABSENT,
        ]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/analytics/attendance?period=month&group_id='.$groupA->id)
            ->assertOk()
            ->assertJsonPath('data.summary.rate', 100)
            ->assertJsonPath('data.filters.group_id', $groupA->id)
            ->assertJsonPath('data.filters.scope_active', true);
    }

    public function test_group_filter_scopes_alerts(): void
    {
        Carbon::setTestNow('2026-06-15 12:00:00');

        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        $groupA = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $groupB = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $course = Course::factory()->create();
        $student = StudentFactory::new()->create(['status' => 'active']);
        $groupA->students()->attach($student->id, ['membership_status' => 'active']);
        $groupB->students()->attach($student->id, ['membership_status' => 'active']);

        foreach (['2026-06-10 10:00:00', '2026-06-11 10:00:00'] as $startTime) {
            foreach ([$groupA, $groupB] as $group) {
                $lesson = Lesson::factory()->create([
                    'group_id' => $group->id,
                    'course_id' => $course->id,
                    'teacher_id' => $teacher->id,
                    'start_time' => Carbon::parse($startTime),
                    'end_time' => Carbon::parse($startTime)->addHour(),
                    'status' => Lesson::STATUS_COMPLETED,
                    'is_closed' => false,
                ]);

                AttendanceRecord::create([
                    'lesson_id' => $lesson->id,
                    'student_id' => $student->id,
                    'status' => AttendanceRecord::STATUS_ABSENT,
                ]);
            }
        }

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/analytics/attendance?period=month')
            ->assertOk()
            ->assertJsonPath('data.filters.scope_active', false)
            ->assertJsonCount(2, 'data.alerts.consecutive_absent');

        $this->getJson('/api/admin/analytics/attendance?period=month&group_id='.$groupA->id)
            ->assertOk()
            ->assertJsonPath('data.filters.scope_active', true)
            ->assertJsonCount(1, 'data.alerts.consecutive_absent')
            ->assertJsonPath('data.alerts.consecutive_absent.0.group_id', $groupA->id);

        Carbon::setTestNow();
    }

    public function test_lessons_include_attendance_journal_meta(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $course = Course::factory()->create();
        $students = StudentFactory::new()->count(2)->create();
        foreach ($students as $student) {
            $group->students()->attach($student->id, ['membership_status' => 'active']);
        }

        $lesson = Lesson::factory()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => now()->subDay(),
            'end_time' => now()->subDay()->addHour(),
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => false,
        ]);

        AttendanceRecord::create([
            'lesson_id' => $lesson->id,
            'student_id' => $students[0]->id,
            'status' => AttendanceRecord::STATUS_PRESENT,
        ]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/lessons?only_past=1&exclude_cancelled=1&group_id='.$group->id)
            ->assertOk()
            ->assertJsonPath('data.lessons.0.attendance_journal.filled', 1)
            ->assertJsonPath('data.lessons.0.attendance_journal.expected', 2)
            ->assertJsonPath('data.lessons.0.attendance_journal.is_complete', false);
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
