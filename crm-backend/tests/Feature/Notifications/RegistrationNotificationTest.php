<?php

namespace Tests\Feature\Notifications;

use App\Models\User;
use App\Notifications\NewStudentRegistrationNotification;
use App\Notifications\TeacherRegistrationApprovedNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class RegistrationNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_registration_notifies_admins_and_requires_approval(): void
    {
        Notification::fake();

        $admin = $this->createUserWithRole('admin');
        $manager = User::factory()->create(['status' => User::STATUS_ACTIVE]);
        $manager->assignRole('manager');

        $this->post('/register', [
            'last_name' => 'Студент',
            'first_name' => 'Новий',
            'patronymic' => 'Тестович',
            'phone' => '+380501112233',
            'email' => 'student@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'referral_manager_id' => $manager->id,
            'parent_contacts' => [
                [
                    'full_name' => 'Петренко Іван',
                    'phone' => '+380671112233',
                    'relationship' => 'father',
                ],
            ],
            'is_password_reset_required' => true,
        ])->assertNoContent();

        $student = User::where('email', 'student@example.com')->first();
        $this->assertNotNull($student);
        $this->assertSame(User::STATUS_PENDING, $student->status);

        Notification::assertSentTo($admin, NewStudentRegistrationNotification::class);
    }

    public function test_legacy_approve_sends_notification_to_pending_teacher(): void
    {
        Notification::fake();
        Mail::fake();

        $admin = $this->createUserWithRole('admin');
        $teacher = User::factory()->create([
            'email' => 'teacher@example.com',
            'status' => User::STATUS_PENDING,
            'registration_comment' => 'Досвід.',
        ]);
        $teacher->syncRoles(['teacher']);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/registration-requests/{$teacher->id}/approve")
            ->assertOk();

        Notification::assertSentTo(
            $teacher,
            TeacherRegistrationApprovedNotification::class,
            function (TeacherRegistrationApprovedNotification $notification, array $channels): bool {
                return in_array('database', $channels, true)
                    && in_array('mail', $channels, true);
            },
        );
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->syncRoles([$roleName]);

        return $user;
    }
}
