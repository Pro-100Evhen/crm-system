<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class RegistrationRequestControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_list_pending_teacher_registration_requests(): void
    {
        $admin = $this->createUserWithRole('admin');
        $pendingTeacher = $this->createPendingTeacher([
            'name' => 'Pending Teacher',
            'email' => 'pending@example.com',
            'registration_comment' => '10 років досвіду.',
        ]);
        $activeTeacher = User::factory()->create([
            'email' => 'active@example.com',
            'status' => User::STATUS_ACTIVE,
        ]);
        $activeTeacher->syncRoles(['teacher']);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/registration-requests')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $pendingTeacher->id)
            ->assertJsonPath('data.0.email', 'pending@example.com')
            ->assertJsonPath('data.0.registration_comment', '10 років досвіду.');
    }

    public function test_teacher_cannot_access_registration_requests(): void
    {
        $teacher = $this->createUserWithRole('teacher');

        Sanctum::actingAs($teacher);

        $this->getJson('/api/admin/registration-requests')->assertForbidden();
    }

    public function test_admin_can_approve_pending_teacher(): void
    {
        $admin = $this->createUserWithRole('admin');
        $pendingTeacher = $this->createPendingTeacher([
            'email' => 'approve@example.com',
        ]);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/registration-requests/{$pendingTeacher->id}/approve")
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.status', User::STATUS_ACTIVE);

        $this->assertDatabaseHas('users', [
            'id' => $pendingTeacher->id,
            'status' => User::STATUS_ACTIVE,
        ]);
    }

    public function test_admin_can_reject_pending_teacher(): void
    {
        $admin = $this->createUserWithRole('admin');
        $pendingTeacher = $this->createPendingTeacher([
            'email' => 'reject@example.com',
        ]);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/registration-requests/{$pendingTeacher->id}/reject")
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.status', User::STATUS_REJECTED);

        $this->assertDatabaseHas('users', [
            'id' => $pendingTeacher->id,
            'status' => User::STATUS_REJECTED,
        ]);
    }

    public function test_admin_cannot_approve_non_pending_teacher(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = User::factory()->create([
            'status' => User::STATUS_ACTIVE,
        ]);
        $teacher->syncRoles(['teacher']);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/registration-requests/{$teacher->id}/approve")
            ->assertUnprocessable()
            ->assertJsonValidationErrors('user');
    }

    public function test_admin_can_approve_pending_student(): void
    {
        $admin = $this->createUserWithRole('admin');
        $student = User::factory()->create([
            'email' => 'student-pending@example.com',
            'status' => User::STATUS_PENDING,
        ]);
        $student->syncRoles(['student']);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/registration-requests/{$student->id}/approve")
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.status', User::STATUS_ACTIVE);

        $this->assertDatabaseHas('users', [
            'id' => $student->id,
            'status' => User::STATUS_ACTIVE,
        ]);
    }

    public function test_admin_can_list_pending_student_registration_requests(): void
    {
        $admin = $this->createUserWithRole('admin');
        $student = User::factory()->create([
            'name' => 'Pending Student',
            'email' => 'pending-student@example.com',
            'phone' => '+380501112233',
            'status' => User::STATUS_PENDING,
        ]);
        $student->syncRoles(['student']);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/registration-requests')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.0.id', $student->id)
            ->assertJsonPath('data.0.role', 'student')
            ->assertJsonPath('data.0.phone', '+380501112233');
    }

    public function test_admin_approve_pending_student_notifies_student(): void
    {
        Notification::fake();

        $admin = $this->createUserWithRole('admin');
        $student = User::factory()->create([
            'email' => 'student-approved@example.com',
            'status' => User::STATUS_PENDING,
        ]);
        $student->syncRoles(['student']);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/registration-requests/{$student->id}/approve")
            ->assertOk();

        Notification::assertSentTo(
            $student->fresh(),
            \App\Notifications\StudentRegistrationApprovedNotification::class,
        );
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'student', 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->syncRoles([$roleName]);

        return $user;
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function createPendingTeacher(array $attributes = []): User
    {
        $user = User::factory()->create(array_merge([
            'status' => User::STATUS_PENDING,
            'registration_comment' => 'Досвід викладання.',
        ], $attributes));
        $user->syncRoles(['teacher']);

        return $user;
    }
}
