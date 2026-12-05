<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedManagerRole();
    }

    private function seedManagerRole(): void
    {
        if (! \Spatie\Permission\Models\Role::where('name', 'manager')->exists()) {
            \Spatie\Permission\Models\Role::create(['name' => 'manager']);
        }
    }

    private function createActiveManager(): User
    {
        $manager = User::factory()->create(['status' => User::STATUS_ACTIVE]);
        $manager->assignRole('manager');

        return $manager;
    }

    /** @return array<string, mixed> */
    private function validRegistrationPayload(array $overrides = []): array
    {
        $managerId = $overrides['referral_manager_id'] ?? $this->createActiveManager()->id;

        return array_merge([
            'last_name' => 'Шевченко',
            'first_name' => 'Тарас',
            'patronymic' => 'Григорович',
            'phone' => '+380501234567',
            'email' => 'student@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'referral_manager_id' => $managerId,
            'parent_contacts' => [
                [
                    'full_name' => 'Петренко Іван',
                    'phone' => '+380671112233',
                    'relationship' => 'father',
                ],
            ],
            'is_password_reset_required' => true,
        ], $overrides);
    }

    public function test_student_can_register_and_is_logged_in_with_pending_status(): void
    {
        $response = $this->post('/register', $this->validRegistrationPayload());

        $this->assertAuthenticated();
        $response->assertNoContent();

        $user = User::where('email', 'student@example.com')->first();
        $this->assertNotNull($user);
        $this->assertSame('Шевченко Тарас Григорович', $user->name);
        $this->assertSame('+380501234567', $user->phone);
        $this->assertSame(User::STATUS_PENDING, $user->status);
        $this->assertTrue($user->hasRole('student'));
        $this->assertTrue($user->is_password_reset_required);
    }

    public function test_pending_student_cannot_login_after_registration(): void
    {
        $this->post('/register', $this->validRegistrationPayload());
        $this->post('/logout');

        $response = $this->post('/login', [
            'email' => 'student@example.com',
            'password' => 'password',
        ]);

        $this->assertGuest();
        $response->assertSessionHasErrors([
            'email' => 'Ваш аккаунт очікує перевірки адміністратором',
        ]);
    }

    public function test_duplicate_email_is_rejected(): void
    {
        User::factory()->create(['email' => 'student@example.com']);

        $response = $this->post('/register', $this->validRegistrationPayload([
            'email' => 'student@example.com',
        ]));

        $response->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public function test_registration_is_disabled_when_config_flag_is_false(): void
    {
        config(['registration.enabled' => false]);

        $response = $this->post('/register', $this->validRegistrationPayload());

        $response->assertForbidden();
        $this->assertGuest();
    }

    public function test_student_can_register_with_parent_contacts_and_manager(): void
    {
        $manager = $this->createActiveManager();

        $response = $this->post('/register', $this->validRegistrationPayload([
            'referral_manager_id' => $manager->id,
            'parent_contacts' => [
                [
                    'full_name' => 'Петренко Іван',
                    'phone' => '+380671112233',
                    'relationship' => 'father',
                ],
            ],
        ]));

        $response->assertNoContent();

        $user = User::where('email', 'student@example.com')->firstOrFail();
        $this->assertSame($manager->id, $user->referral_manager_id);
        $this->assertEquals([
            [
                'full_name' => 'Петренко Іван',
                'phone' => '+380671112233',
                'relationship' => 'Батько',
            ],
        ], $user->parent_contacts);
    }

    public function test_registration_requires_manager_and_parent_contacts(): void
    {
        $response = $this->post('/register', [
            'last_name' => 'Шевченко',
            'first_name' => 'Тарас',
            'patronymic' => 'Григорович',
            'phone' => '+380501234567',
            'email' => 'student@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $response->assertSessionHasErrors(['referral_manager_id', 'parent_contacts']);
        $this->assertGuest();
    }

    public function test_registration_rejects_inactive_manager(): void
    {
        $manager = User::factory()->create(['status' => User::STATUS_PENDING]);
        $manager->assignRole('manager');

        $response = $this->post('/register', $this->validRegistrationPayload([
            'referral_manager_id' => $manager->id,
        ]));

        $response->assertSessionHasErrors('referral_manager_id');
    }

    public function test_registration_requires_relationship_other_for_other_option(): void
    {
        $response = $this->post('/register', $this->validRegistrationPayload([
            'parent_contacts' => [
                [
                    'full_name' => 'Петренко Марія',
                    'phone' => '+380671112244',
                    'relationship' => 'other',
                ],
            ],
        ]));

        $response->assertSessionHasErrors('parent_contacts.0.relationship_other');
    }
}
