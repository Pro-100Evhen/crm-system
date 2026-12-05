<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ProfileApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Role::findOrCreate('admin');
        Role::findOrCreate('teacher');
        Role::findOrCreate('student');
        Storage::fake('public');
    }

    public function test_user_can_update_profile_fields(): void
    {
        $user = User::factory()->create([
            'phone' => null,
        ]);
        $user->syncRoles(['admin']);

        Sanctum::actingAs($user);

        $this->putJson('/api/profile/data', [
            'name' => 'Updated Name',
            'email' => 'updated@example.com',
            'phone' => '+380501234567',
            'presence_status' => 'vacation',
            'presence_note' => 'До понеділка',
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated Name')
            ->assertJsonPath('data.phone', '+380501234567')
            ->assertJsonPath('data.presence_status', 'vacation')
            ->assertJsonPath('data.presence_note', 'До понеділка');
    }

    public function test_teacher_can_update_teacher_fields(): void
    {
        $teacher = User::factory()->create();
        $teacher->syncRoles(['teacher']);

        Sanctum::actingAs($teacher);

        $this->putJson('/api/profile/data', [
            'name' => $teacher->name,
            'email' => $teacher->email,
            'specialization' => 'English B2',
            'weekly_load' => 18,
        ])
            ->assertOk()
            ->assertJsonPath('data.specialization', 'English B2')
            ->assertJsonPath('data.weekly_load', 18);
    }

    public function test_user_can_upload_and_remove_avatar(): void
    {
        $user = User::factory()->create();
        $user->syncRoles(['admin']);

        Sanctum::actingAs($user);

        $upload = $this->post('/api/profile/avatar', [
            'avatar' => UploadedFile::fake()->create('avatar.jpg', 1024, 'image/jpeg'),
        ], [
            'Accept' => 'application/json',
        ]);

        $upload->assertOk()
            ->assertJsonPath('status', 'success');

        $avatarPath = $upload->json('data.avatar_path');
        $this->assertNotNull($avatarPath);
        Storage::disk('public')->assertExists($avatarPath);

        $this->deleteJson('/api/profile/avatar')
            ->assertOk()
            ->assertJsonPath('data.avatar_url', null);

        Storage::disk('public')->assertMissing($avatarPath);
    }

    public function test_student_cannot_see_presence_in_chat_user_resource(): void
    {
        $student = User::factory()->create([
            'presence_status' => User::PRESENCE_DND,
            'presence_note' => 'На парі',
        ]);
        $student->syncRoles(['student']);

        $viewer = User::factory()->create();
        $viewer->syncRoles(['student']);

        Sanctum::actingAs($viewer);

        $request = request()->setUserResolver(fn () => $viewer);
        $response = (new \App\Http\Resources\ChatUserResource($student))->toArray($request);

        $this->assertArrayNotHasKey('presence_status', $response);
        $this->assertArrayNotHasKey('presence_note', $response);
    }

    public function test_admin_can_see_presence_in_chat_user_resource(): void
    {
        $teacher = User::factory()->create([
            'presence_status' => User::PRESENCE_COMMUTING,
            'presence_note' => '30 хв',
        ]);
        $teacher->syncRoles(['teacher']);

        $admin = User::factory()->create();
        $admin->syncRoles(['admin']);

        Sanctum::actingAs($admin);

        $request = request()->setUserResolver(fn () => $admin);
        $response = (new \App\Http\Resources\ChatUserResource($teacher))->toArray($request);

        $this->assertSame(User::PRESENCE_COMMUTING, $response['presence_status']);
        $this->assertSame('30 хв', $response['presence_note']);
    }
}
