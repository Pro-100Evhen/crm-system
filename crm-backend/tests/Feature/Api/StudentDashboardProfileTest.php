<?php

namespace Tests\Feature\Api;

use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class StudentDashboardProfileTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Role::findOrCreate('student');
        Storage::fake('public');
    }

    public function test_student_can_update_own_profile(): void
    {
        $student = StudentFactory::new()->create([
            'email' => 'student@example.com',
            'phone' => null,
            'status' => 'active',
        ]);

        Sanctum::actingAs($student);

        $this->patchJson("/api/student/{$student->id}/profile", [
            'email' => 'updated-student@example.com',
            'phone' => '+380501234567',
        ])
            ->assertOk()
            ->assertJsonPath('data.email', 'updated-student@example.com')
            ->assertJsonPath('data.phone', '+380501234567');

        $this->assertDatabaseHas('users', [
            'id' => $student->id,
            'email' => 'updated-student@example.com',
            'phone' => '+380501234567',
        ]);
    }

    public function test_student_cannot_update_another_students_profile(): void
    {
        $student = StudentFactory::new()->create(['status' => 'active']);
        $otherStudent = StudentFactory::new()->create(['status' => 'active']);

        Sanctum::actingAs($student);

        $this->patchJson("/api/student/{$otherStudent->id}/profile", [
            'email' => 'hacked@example.com',
            'phone' => '+380501234567',
        ])
            ->assertForbidden();
    }

    public function test_student_can_upload_and_remove_avatar(): void
    {
        $student = StudentFactory::new()->create(['status' => 'active']);

        Sanctum::actingAs($student);

        $upload = $this->post("/api/student/{$student->id}/avatar", [
            'avatar' => UploadedFile::fake()->create('avatar.jpg', 1024, 'image/jpeg'),
        ], [
            'Accept' => 'application/json',
        ]);

        $upload->assertOk()
            ->assertJsonPath('status', 'success');

        $avatarPath = $upload->json('data.avatar_path');
        $this->assertNotNull($avatarPath);
        Storage::disk('public')->assertExists($avatarPath);

        $this->deleteJson("/api/student/{$student->id}/avatar")
            ->assertOk()
            ->assertJsonPath('data.avatar_url', null);

        Storage::disk('public')->assertMissing($avatarPath);
    }
}
