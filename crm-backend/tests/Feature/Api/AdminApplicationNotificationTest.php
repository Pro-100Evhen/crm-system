<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminApplicationNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_request_notification_disappears_after_approve(): void
    {
        $admin = $this->createUserWithRole('admin');
        $student = User::factory()->create([
            'status' => 'pending',
            'name' => 'Pending Student',
            'email' => 'pending@example.com',
        ]);
        $student->assignRole('student');

        $this->seedRegistrationNotification($admin, $student);

        Sanctum::actingAs($admin);

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 1);

        $this->postJson("/api/admin/registration-requests/{$student->id}/approve")
            ->assertOk();

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 0);

        $types = collect($this->getJson('/api/notifications')->json('data'))->pluck('type')->all();
        $this->assertNotContains('registration_request', $types);
    }

    public function test_registration_request_notification_disappears_after_reject(): void
    {
        $admin = $this->createUserWithRole('admin');
        $student = User::factory()->create([
            'status' => 'pending',
            'name' => 'Rejected Student',
            'email' => 'rejected@example.com',
        ]);
        $student->assignRole('student');

        $this->seedRegistrationNotification($admin, $student);

        Sanctum::actingAs($admin);

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 1);

        $this->postJson("/api/admin/registration-requests/{$student->id}/reject")
            ->assertOk();

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 0);
    }

    public function test_job_application_notification_disappears_after_reject(): void
    {
        $admin = $this->createUserWithRole('admin');
        $now = now();

        $vacancyId = DB::table('job_vacancies')->insertGetId([
            'title' => 'English Teacher',
            'description' => 'Teach English',
            'requirements' => 'Experience',
            'is_published' => true,
            'created_by' => $admin->id,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $applicationId = DB::table('job_applications')->insertGetId([
            'job_vacancy_id' => $vacancyId,
            'name' => 'Candidate Name',
            'email' => 'candidate@example.com',
            'phone' => '+380501112233',
            'cover_letter' => 'I want to teach.',
            'cv_path' => 'job-applications/cv/test.pdf',
            'cv_original_name' => 'cv.pdf',
            'status' => 'pending',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $this->seedJobApplicationNotification(
            $admin,
            $applicationId,
            $vacancyId,
            'Candidate Name',
            'candidate@example.com',
            'English Teacher',
        );

        Sanctum::actingAs($admin);

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 1);

        $this->postJson("/api/admin/job-applications/{$applicationId}/reject")
            ->assertOk();

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 0);

        $types = collect($this->getJson('/api/notifications')->json('data'))->pluck('type')->all();
        $this->assertNotContains('job_application', $types);
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'student', 'guard_name' => 'web']);

        $user = User::factory()->create(['status' => 'active']);
        $user->assignRole($roleName);

        return $user;
    }

    private function seedRegistrationNotification(User $admin, User $applicant): void
    {
        $admin->notifications()->create([
            'id' => (string) Str::uuid(),
            'type' => 'App\Notifications\NewStudentRegistrationNotification',
            'data' => [
                'type' => 'registration_request',
                'title' => 'Нова заявка студента',
                'subtitle' => $applicant->name,
                'href' => '/admin/administration/registration-requests',
                'meta' => [
                    'user_id' => $applicant->id,
                    'email' => $applicant->email,
                    'role' => 'student',
                ],
            ],
        ]);
    }

    private function seedJobApplicationNotification(
        User $admin,
        int $applicationId,
        int $vacancyId,
        string $candidateName,
        string $candidateEmail,
        string $vacancyTitle,
    ): void {
        $admin->notifications()->create([
            'id' => (string) Str::uuid(),
            'type' => 'App\Notifications\NewJobApplicationNotification',
            'data' => [
                'type' => 'job_application',
                'title' => 'Новий відгук на вакансію',
                'subtitle' => $candidateName.' · '.$vacancyTitle,
                'href' => '/admin/administration/job-applications',
                'meta' => [
                    'application_id' => $applicationId,
                    'vacancy_id' => $vacancyId,
                    'email' => $candidateEmail,
                ],
            ],
        ]);
    }
}
