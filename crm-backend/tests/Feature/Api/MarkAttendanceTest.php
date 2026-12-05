<?php

namespace Tests\Feature\Api;

use App\Models\AttendanceRecord;
use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class MarkAttendanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_teacher_can_mark_attendance_and_update_existing_record(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::factory()->create();
        $student = StudentFactory::new()->create();
        $group->students()->attach($student->id);

        $lesson = Lesson::factory()->completed()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
        ]);

        Sanctum::actingAs($teacher);

        $this->postJson("/api/teacher/lessons/{$lesson->id}/attendance", [
            'records' => [
                [
                    'student_id' => $student->id,
                    'status' => AttendanceRecord::STATUS_PRESENT,
                    'grade' => 9,
                    'notes' => 'Good work',
                ],
            ],
        ])
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.records.0.student_id', $student->id)
            ->assertJsonPath('data.records.0.status', AttendanceRecord::STATUS_PRESENT)
            ->assertJsonPath('data.records.0.grade', 9);

        $this->assertDatabaseHas('attendance_records', [
            'lesson_id' => $lesson->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_PRESENT,
            'grade' => 9,
            'notes' => 'Good work',
        ]);

        $this->postJson("/api/teacher/lessons/{$lesson->id}/attendance", [
            'records' => [
                [
                    'student_id' => $student->id,
                    'status' => AttendanceRecord::STATUS_LATE,
                    'grade' => 7,
                ],
            ],
        ])
            ->assertOk()
            ->assertJsonPath('data.records.0.status', AttendanceRecord::STATUS_LATE);

        $this->assertDatabaseCount('attendance_records', 1);
        $this->assertDatabaseHas('attendance_records', [
            'lesson_id' => $lesson->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_LATE,
            'grade' => 7,
        ]);
    }

    public function test_teacher_cannot_mark_attendance_for_foreign_group_student(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::factory()->create();
        $foreignStudent = StudentFactory::new()->create();

        $lesson = Lesson::factory()->completed()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
        ]);

        Sanctum::actingAs($teacher);

        $this->postJson("/api/teacher/lessons/{$lesson->id}/attendance", [
            'records' => [
                [
                    'student_id' => $foreignStudent->id,
                    'status' => AttendanceRecord::STATUS_PRESENT,
                ],
            ],
        ])->assertStatus(422);
    }

    public function test_teacher_cannot_mark_attendance_for_non_student_user(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $admin = $this->createUserWithRole('admin');
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::factory()->create();

        $lesson = Lesson::factory()->completed()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
        ]);

        Sanctum::actingAs($teacher);

        $this->postJson("/api/teacher/lessons/{$lesson->id}/attendance", [
            'records' => [
                [
                    'student_id' => $admin->id,
                    'status' => AttendanceRecord::STATUS_PRESENT,
                ],
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['records.0.student_id']);
    }

    public function test_teacher_cannot_mark_attendance_on_cancelled_lesson(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::factory()->create();
        $student = StudentFactory::new()->create();
        $group->students()->attach($student->id);

        $lesson = Lesson::factory()->cancelled()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
        ]);

        Sanctum::actingAs($teacher);

        $this->postJson("/api/teacher/lessons/{$lesson->id}/attendance", [
            'records' => [
                [
                    'student_id' => $student->id,
                    'status' => AttendanceRecord::STATUS_PRESENT,
                ],
            ],
        ])->assertForbidden();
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
