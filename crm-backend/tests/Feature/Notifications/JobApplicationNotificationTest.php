<?php

namespace Tests\Feature\Notifications;

use App\Models\JobVacancy;
use App\Models\User;
use App\Notifications\NewJobApplicationNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class JobApplicationNotificationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
    }

    public function test_job_application_notifies_admins(): void
    {
        Notification::fake();
        Mail::fake();

        $adminOne = User::factory()->create();
        $adminOne->assignRole('admin');
        $adminTwo = User::factory()->create();
        $adminTwo->assignRole('admin');

        $vacancy = JobVacancy::query()->create([
            'title' => 'Math Teacher',
            'description' => 'High school',
            'is_published' => true,
        ]);

        $file = UploadedFile::fake()->create('cv.pdf', 50, 'application/pdf');

        $this->post('/api/vacancies/'.$vacancy->id.'/applications', [
            'name' => 'New Teacher',
            'email' => 'teacher@example.com',
            'cover_letter' => '3 years experience.',
            'cv' => $file,
        ])->assertCreated();

        Notification::assertSentTo(
            [$adminOne, $adminTwo],
            NewJobApplicationNotification::class,
        );
    }

    public function test_admin_sees_job_application_in_notifications_feed(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $vacancy = JobVacancy::query()->create([
            'title' => 'Feed Vacancy',
            'description' => 'Desc',
            'is_published' => true,
        ]);

        $file = UploadedFile::fake()->create('cv.pdf', 50, 'application/pdf');

        $this->post('/api/vacancies/'.$vacancy->id.'/applications', [
            'name' => 'Feed Teacher',
            'email' => 'feed-teacher@example.com',
            'cover_letter' => 'Experience.',
            'cv' => $file,
        ])->assertCreated();

        Sanctum::actingAs($admin);

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 1);

        $this->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.type', 'job_application')
            ->assertJsonPath('data.0.href', '/admin/administration/job-applications');
    }
}
