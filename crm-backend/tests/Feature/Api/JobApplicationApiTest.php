<?php

namespace Tests\Feature\Api;

use App\Models\JobApplication;
use App\Models\JobVacancy;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class JobApplicationApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
    }

    public function test_public_can_list_published_vacancies_only(): void
    {
        JobVacancy::query()->create([
            'title' => 'Published',
            'description' => 'Desc',
            'is_published' => true,
        ]);
        JobVacancy::query()->create([
            'title' => 'Draft',
            'description' => 'Hidden',
            'is_published' => false,
        ]);

        $this->getJson('/api/vacancies')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Published');
    }

    public function test_guest_can_submit_application_with_cv(): void
    {
        Notification::fake();

        $vacancy = JobVacancy::query()->create([
            'title' => 'English Teacher',
            'description' => 'Teach adults',
            'is_published' => true,
        ]);

        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $file = UploadedFile::fake()->create('resume.pdf', 100, 'application/pdf');

        $this->post('/api/vacancies/'.$vacancy->id.'/applications', [
            'name' => 'Jane Teacher',
            'email' => 'jane@example.com',
            'phone' => '+380501112233',
            'cover_letter' => 'Five years of teaching experience.',
            'cv' => $file,
        ])->assertCreated()
            ->assertJsonPath('data.status', 'pending');

        $this->assertDatabaseHas('job_applications', [
            'email' => 'jane@example.com',
            'job_vacancy_id' => $vacancy->id,
            'status' => JobApplication::STATUS_PENDING,
        ]);
    }

    public function test_admin_can_approve_application_and_create_teacher(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');
        Sanctum::actingAs($admin);

        $vacancy = JobVacancy::query()->create([
            'title' => 'German Teacher',
            'description' => 'Evening groups',
            'is_published' => true,
        ]);

        $application = JobApplication::query()->create([
            'job_vacancy_id' => $vacancy->id,
            'name' => 'John Teacher',
            'email' => 'john@example.com',
            'cover_letter' => 'Experienced teacher.',
            'cv_path' => 'job-applications/cv/test.pdf',
            'cv_original_name' => 'test.pdf',
            'status' => JobApplication::STATUS_PENDING,
        ]);

        $this->postJson("/api/admin/job-applications/{$application->id}/approve")
            ->assertOk();

        $application->refresh();
        $this->assertSame(JobApplication::STATUS_APPROVED, $application->status);
        $this->assertNotNull($application->user_id);

        $teacher = User::find($application->user_id);
        $this->assertNotNull($teacher);
        $this->assertTrue($teacher->hasRole('teacher'));
        $this->assertTrue($teacher->is_password_reset_required);
    }

    public function test_admin_can_reject_application(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');
        Sanctum::actingAs($admin);

        $vacancy = JobVacancy::query()->create([
            'title' => 'French Teacher',
            'description' => 'Kids groups',
            'is_published' => true,
        ]);

        $application = JobApplication::query()->create([
            'job_vacancy_id' => $vacancy->id,
            'name' => 'Rejected User',
            'email' => 'reject@example.com',
            'cover_letter' => 'Short letter.',
            'cv_path' => 'job-applications/cv/test.pdf',
            'cv_original_name' => 'test.pdf',
            'status' => JobApplication::STATUS_PENDING,
        ]);

        $this->postJson("/api/admin/job-applications/{$application->id}/reject")
            ->assertOk();

        $this->assertSame(JobApplication::STATUS_REJECTED, $application->fresh()->status);
    }
}
