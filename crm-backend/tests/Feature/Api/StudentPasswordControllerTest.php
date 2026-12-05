<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class StudentPasswordControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_session_remains_valid_after_forced_password_change(): void
    {
        $student = StudentFactory::new()->create([
            'email' => 'forced-reset-student@example.com',
            'password' => 'old-password',
            'status' => 'active',
            'is_password_reset_required' => true,
        ]);

        $this->get('/sanctum/csrf-cookie')->assertNoContent();

        $this->post('/login', [
            'email' => 'forced-reset-student@example.com',
            'password' => 'old-password',
        ])->assertNoContent();

        $this->patchJson("/api/users/{$student->id}/password", [
            'password' => 'new-password-1',
            'password_confirmation' => 'new-password-1',
        ])->assertOk();

        $this->assertFalse($student->fresh()->is_password_reset_required);

        $this->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('data.id', $student->id);
    }

    public function test_student_with_forced_reset_can_update_own_password_without_current_password(): void
    {
        $student = StudentFactory::new()->create([
            'password' => 'old-password',
            'status' => 'active',
            'is_password_reset_required' => true,
        ]);

        Sanctum::actingAs($student);

        $this->patchJson("/api/users/{$student->id}/password", [
            'password' => 'new-password-1',
            'password_confirmation' => 'new-password-1',
        ])->assertOk()
            ->assertJsonPath('status', 'success');

        $student->refresh();

        $this->assertTrue(Hash::check('new-password-1', $student->password));
        $this->assertFalse($student->is_password_reset_required);
    }

    public function test_student_without_forced_reset_must_provide_current_password(): void
    {
        $student = StudentFactory::new()->create([
            'password' => 'old-password',
            'status' => 'active',
            'is_password_reset_required' => false,
        ]);

        Sanctum::actingAs($student);

        $this->patchJson("/api/users/{$student->id}/password", [
            'password' => 'new-password-1',
            'password_confirmation' => 'new-password-1',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['current_password']);
    }

    public function test_admin_can_update_student_password(): void
    {
        $admin = $this->createUserWithRole('admin');
        $student = StudentFactory::new()->create([
            'password' => 'old-password',
            'is_password_reset_required' => true,
        ]);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/users/{$student->id}/password", [
            'password' => 'admin-set-password',
            'password_confirmation' => 'admin-set-password',
        ])->assertOk();

        $student->refresh();

        $this->assertTrue(Hash::check('admin-set-password', $student->password));
        $this->assertFalse($student->is_password_reset_required);
    }

    public function test_student_with_forced_reset_is_blocked_from_dashboard(): void
    {
        $student = StudentFactory::new()->create([
            'is_password_reset_required' => true,
            'status' => 'active',
        ]);

        Sanctum::actingAs($student);

        $this->getJson("/api/student/{$student->id}/dashboard")
            ->assertForbidden()
            ->assertJsonPath('message', 'Потрібно змінити пароль перед продовженням роботи.');
    }

    public function test_student_with_forced_reset_can_still_read_current_user(): void
    {
        $student = StudentFactory::new()->create(['is_password_reset_required' => true]);

        Sanctum::actingAs($student);

        $this->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('data.id', $student->id)
            ->assertJsonPath('data.is_password_reset_required', true);
    }

    public function test_student_with_forced_reset_cannot_update_other_student_password(): void
    {
        $student = StudentFactory::new()->create(['is_password_reset_required' => true]);
        $otherStudent = StudentFactory::new()->create(['is_password_reset_required' => true]);

        Sanctum::actingAs($student);

        $this->patchJson("/api/users/{$otherStudent->id}/password", [
            'password' => 'new-password-1',
            'password_confirmation' => 'new-password-1',
        ])->assertForbidden();
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->assignRole($roleName);

        return $user;
    }
}
