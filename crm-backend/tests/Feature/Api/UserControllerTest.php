<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class UserControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_student_user(): void
    {
        $admin = $this->createUserWithRole('admin');

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/users', [
            'name' => 'New Student',
            'email' => 'new-student@example.com',
            'password' => 'password123',
            'role' => 'student',
        ])
            ->assertCreated()
            ->assertJsonPath('data.roles.0.name', 'student')
            ->assertJsonPath('data.is_password_reset_required', true);
    }

    public function test_admin_can_update_teacher_profile(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = User::factory()->create([
            'specialization' => 'English',
            'weekly_load' => 10,
        ]);
        $teacher->assignRole('teacher');

        Sanctum::actingAs($admin);

        $this->putJson("/api/admin/users/{$teacher->id}", [
            'name' => 'Updated Teacher',
            'email' => 'updated-teacher@example.com',
            'specialization' => 'German',
            'weekly_load' => 25,
            'status' => 'active',
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated Teacher')
            ->assertJsonPath('data.specialization', 'German')
            ->assertJsonPath('data.weekly_load', 25);
    }

    public function test_admin_can_create_teacher_user(): void
    {
        $admin = $this->createUserWithRole('admin');

        Sanctum::actingAs($admin);

        $payload = [
            'name' => 'New Teacher',
            'email' => 'new-teacher@example.com',
            'password' => 'password123',
            'role' => 'teacher',
            'specialization' => 'English',
            'weekly_load' => 20,
        ];

        $this->postJson('/api/admin/users', $payload)
            ->assertCreated()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.email', 'new-teacher@example.com')
            ->assertJsonPath('data.roles.0.name', 'teacher');

        $this->assertDatabaseHas('users', [
            'email' => 'new-teacher@example.com',
            'specialization' => 'English',
            'weekly_load' => 20,
        ]);
    }

    public function test_admin_can_create_manager_user(): void
    {
        $admin = $this->createUserWithRole('admin');

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/users', [
            'name' => 'New Manager',
            'email' => 'new-manager@example.com',
            'password' => 'password123',
            'role' => 'manager',
        ])
            ->assertCreated()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.email', 'new-manager@example.com')
            ->assertJsonPath('data.roles.0.name', 'manager')
            ->assertJsonPath('data.is_password_reset_required', false);

        $this->assertDatabaseHas('users', [
            'email' => 'new-manager@example.com',
            'status' => 'active',
        ]);
    }

    public function test_admin_cannot_change_own_role(): void
    {
        $admin = $this->createUserWithRole('admin');

        Sanctum::actingAs($admin);

        $this->putJson("/api/admin/users/{$admin->id}/role", [
            'role' => 'teacher',
        ])
            ->assertStatus(400)
            ->assertJsonPath('status', 'error');
    }

    public function test_teacher_cannot_list_staff_users(): void
    {
        $teacher = $this->createUserWithRole('teacher');

        Sanctum::actingAs($teacher);

        $this->getJson('/api/admin/users')->assertForbidden();
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'manager', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'student', 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->assignRole($roleName);

        return $user;
    }
}
