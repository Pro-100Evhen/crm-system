<?php

namespace Tests\Feature\Api;

use App\Models\AttendanceRecord;
use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\Payment;
use App\Models\User;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class StudentControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_show_student_with_relations(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        $group = Group::create([
            'name' => 'English A1',
            'teacher_id' => $teacher->id,
            'status' => 'active',
            'max_students' => 10,
            'progress' => 15,
        ]);

        $student = StudentFactory::new()->create([
            'name' => 'Test Student',
            'email' => 'student-show@example.com',
            'status' => 'active',
            'additional_info' => 'Info',
        ]);

        $group->students()->attach($student->id, ['grade' => 90]);

        Payment::create([
            'student_id' => $student->id,
            'amount' => 1500,
            'paid_at' => now(),
        ]);

        $course = Course::factory()->create();
        $lesson = Lesson::factory()->completed()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
        ]);

        AttendanceRecord::factory()->present()->create([
            'lesson_id' => $lesson->id,
            'student_id' => $student->id,
            'grade' => 10,
        ]);

        Sanctum::actingAs($admin);

        $response = $this->getJson("/api/students/{$student->id}");

        $response->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.id', $student->id)
            ->assertJsonPath('data.name', 'Test Student')
            ->assertJsonCount(1, 'data.groups')
            ->assertJsonCount(1, 'data.payments')
            ->assertJsonCount(1, 'data.attendance_records')
            ->assertJsonPath('data.attendance_records.0.status', AttendanceRecord::STATUS_PRESENT)
            ->assertJsonPath('data.attendance_records.0.grade', 10);
    }

    public function test_teacher_can_show_only_own_student(): void
    {
        $teacher = $this->createUserWithRole('teacher');

        $group = Group::create([
            'name' => 'Teacher Group',
            'teacher_id' => $teacher->id,
            'status' => 'active',
            'max_students' => 12,
            'progress' => 20,
        ]);

        $student = StudentFactory::new()->create([
            'name' => 'Owned Student',
            'email' => 'owned-student@example.com',
            'status' => 'active',
        ]);

        $group->students()->attach($student->id);

        Sanctum::actingAs($teacher);

        $this->getJson("/api/students/{$student->id}")
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.id', $student->id);
    }

    public function test_teacher_cannot_show_foreign_student(): void
    {
        $teacherA = $this->createUserWithRole('teacher');
        $teacherB = $this->createUserWithRole('teacher');

        $groupB = Group::create([
            'name' => 'Foreign Group',
            'teacher_id' => $teacherB->id,
            'status' => 'active',
            'max_students' => 10,
            'progress' => 5,
        ]);

        $student = StudentFactory::new()->create([
            'name' => 'Foreign Student',
            'email' => 'foreign-student@example.com',
            'status' => 'active',
        ]);

        $groupB->students()->attach($student->id);

        Sanctum::actingAs($teacherA);

        $this->getJson("/api/students/{$student->id}")
            ->assertForbidden()
            ->assertJsonPath('status', 'error');
    }

    public function test_admin_can_partially_update_student(): void
    {
        $admin = $this->createUserWithRole('admin');

        $student = StudentFactory::new()->create([
            'name' => 'Before Name',
            'email' => 'update-student@example.com',
            'status' => 'active',
            'additional_info' => 'Before info',
        ]);

        Sanctum::actingAs($admin);

        $payload = [
            'additional_info' => 'After info',
        ];

        $response = $this->patchJson("/api/students/{$student->id}", $payload);

        $response->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.id', $student->id)
            ->assertJsonPath('data.additional_info', 'After info')
            ->assertJsonPath('data.name', 'Before Name');

        $this->assertDatabaseHas('users', [
            'id' => $student->id,
            'name' => 'Before Name',
            'additional_info' => 'After info',
        ]);
    }

    public function test_teacher_cannot_update_student(): void
    {
        $teacher = $this->createUserWithRole('teacher');

        $student = StudentFactory::new()->create([
            'name' => 'No Update',
            'email' => 'no-update@example.com',
            'status' => 'active',
        ]);

        Sanctum::actingAs($teacher);

        $this->patchJson("/api/students/{$student->id}", [
            'additional_info' => 'Should fail',
        ])->assertForbidden();
    }

    public function test_manager_can_create_student(): void
    {
        $manager = $this->createUserWithRole('manager');

        Sanctum::actingAs($manager);

        $this->postJson('/api/students', [
            'name' => 'New Client',
            'email' => 'new-client@example.com',
            'phone' => '+380501234567',
            'status' => 'active',
        ])->assertCreated()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.name', 'New Client');

        $this->assertDatabaseHas('users', [
            'name' => 'New Client',
            'email' => 'new-client@example.com',
        ]);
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
