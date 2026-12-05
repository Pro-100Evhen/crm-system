<?php

namespace Tests\Feature\Api;

use App\Models\Group;
use App\Models\User;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class StudentLifecycleControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_update_student_lifecycle(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        $group = Group::create([
            'name' => 'Lifecycle Group',
            'teacher_id' => $teacher->id,
            'status' => 'active',
            'max_students' => 20,
            'progress' => 0,
        ]);

        $student = StudentFactory::new()->create([
            'name' => 'Lifecycle Student',
            'email' => 'lifecycle-student@example.com',
            'phone' => null,
            'status' => 'trial',
        ]);

        Sanctum::actingAs($admin);

        $response = $this->patchJson("/api/students/{$student->id}/lifecycle", [
            'group_id' => $group->id,
            'status' => 'active',
            'phone' => '+380501112233',
        ]);

        $response->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.id', $student->id)
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.phone', '+380501112233');

        $this->assertDatabaseHas('users', [
            'id' => $student->id,
            'status' => 'active',
            'phone' => '+380501112233',
        ]);

        $this->assertDatabaseHas('group_student', [
            'group_id' => $group->id,
            'student_id' => $student->id,
        ]);
    }

    public function test_teacher_cannot_update_student_lifecycle(): void
    {
        $teacher = $this->createUserWithRole('teacher');

        $student = StudentFactory::new()->create([
            'name' => 'Lifecycle Student 2',
            'email' => 'lifecycle-student-2@example.com',
            'status' => 'active',
        ]);

        Sanctum::actingAs($teacher);

        $this->patchJson("/api/students/{$student->id}/lifecycle", [
            'status' => 'inactive',
        ])->assertForbidden()
            ->assertJsonPath('status', 'error');
    }

    public function test_lifecycle_update_changes_student_fields_correctly(): void
    {
        $admin = $this->createUserWithRole('admin');

        $student = StudentFactory::new()->create([
            'name' => 'Before',
            'email' => 'before@example.com',
            'status' => 'trial',
            'phone' => null,
        ]);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/students/{$student->id}/lifecycle", [
            'email' => 'after@example.com',
            'status' => 'inactive',
        ])->assertOk()
            ->assertJsonPath('data.email', 'after@example.com')
            ->assertJsonPath('data.status', 'inactive');

        $this->assertDatabaseHas('users', [
            'id' => $student->id,
            'email' => 'after@example.com',
            'status' => 'inactive',
        ]);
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
