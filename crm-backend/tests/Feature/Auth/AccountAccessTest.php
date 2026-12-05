<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccountAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_pending_teacher_cannot_login(): void
    {
        $user = User::factory()->create([
            'email' => 'pending@example.com',
            'status' => User::STATUS_PENDING,
        ]);

        $response = $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $this->assertGuest();
        $response->assertSessionHasErrors([
            'email' => 'Ваш аккаунт очікує перевірки адміністратором',
        ]);
    }

    public function test_rejected_teacher_cannot_login(): void
    {
        $user = User::factory()->create([
            'email' => 'rejected@example.com',
            'status' => User::STATUS_REJECTED,
        ]);

        $response = $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $this->assertGuest();
        $response->assertSessionHasErrors([
            'email' => 'Вашу заявку відхилено. Ви можете зареєструватися повторно.',
        ]);
    }

    public function test_inactive_user_cannot_login(): void
    {
        $user = User::factory()->create([
            'email' => 'inactive@example.com',
            'status' => User::STATUS_INACTIVE,
        ]);

        $response = $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $this->assertGuest();
        $response->assertSessionHasErrors('email');
    }

    public function test_trial_student_can_login(): void
    {
        $student = StudentFactory::new()->create([
            'status' => User::STATUS_TRIAL,
        ]);

        $response = $this->post('/login', [
            'email' => $student->email,
            'password' => 'password',
        ]);

        $this->assertAuthenticatedAs($student);
        $response->assertNoContent();
    }

    public function test_blocked_user_can_read_current_user_but_not_other_api_routes(): void
    {
        $user = User::factory()->create([
            'status' => User::STATUS_PENDING,
        ]);

        $this->actingAs($user)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('data.status', User::STATUS_PENDING);

        $this->actingAs($user)
            ->getJson('/api/profile/data')
            ->assertForbidden()
            ->assertJsonPath('account_status', User::STATUS_PENDING)
            ->assertJsonPath('message', 'Ваш аккаунт очікує перевірки адміністратором');
    }

    public function test_blocked_user_can_logout(): void
    {
        $user = User::factory()->create([
            'status' => User::STATUS_PENDING,
        ]);

        $response = $this->actingAs($user)->post('/logout');

        $this->assertGuest();
        $response->assertNoContent();
    }
}
