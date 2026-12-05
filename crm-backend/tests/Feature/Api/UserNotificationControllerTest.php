<?php

namespace Tests\Feature\Api;

use App\Models\Chat;
use App\Models\Friendship;
use App\Models\Group;
use App\Models\User;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class UserNotificationControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_lists_chat_and_friend_notifications_for_authenticated_user(): void
    {
        $user = $this->createUserWithRole('teacher');
        $sender = User::factory()->create(['name' => 'Chat Sender']);

        $chat = Chat::create([
            'title' => 'Support chat',
            'is_group' => false,
            'created_by' => $sender->id,
        ]);
        $chat->users()->attach([
            $user->id => ['unread_count' => 2, 'last_read_at' => now()->subHour()],
            $sender->id => ['unread_count' => 0, 'last_read_at' => now()],
        ]);

        Friendship::create([
            'user_id' => $sender->id,
            'friend_id' => $user->id,
            'status' => Friendship::STATUS_PENDING,
        ]);

        Sanctum::actingAs($user);

        $response = $this->getJson('/api/notifications');

        $response->assertOk()
            ->assertJsonPath('status', 'success');

        $types = collect($response->json('data'))->pluck('type')->all();
        $this->assertContains('chat', $types);
        $this->assertContains('friend_request', $types);
    }

    public function test_admin_also_receives_note_notifications(): void
    {
        $admin = $this->createUserWithRole('admin');
        $otherAdmin = $this->createUserWithRole('admin');

        Sanctum::actingAs($otherAdmin);

        $this->postJson('/api/admin/notes', [
            'body' => 'Please review enrollment.',
            'type' => 'task',
            'tagged_admin_ids' => [$admin->id],
        ])->assertCreated();

        Sanctum::actingAs($admin);

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 1);

        $this->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.type', 'note');
    }

    public function test_teacher_receives_note_notification_via_unified_feed(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/notes', [
            'body' => 'Teacher announcement',
            'type' => 'info',
            'audience_roles' => ['teacher'],
        ])->assertCreated();

        Sanctum::actingAs($teacher);

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 1);

        $this->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.type', 'note')
            ->assertJsonPath('data.0.title', 'Teacher announcement');
    }

    public function test_teacher_receives_student_note_notification_via_unified_feed(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $student = StudentFactory::new()->create();

        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $group->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);

        Sanctum::actingAs($admin);

        $this->postJson("/api/students/{$student->id}/notes", [
            'body' => 'Нова нотатка про студента',
            'type' => 'alert',
            'audience_roles' => ['teacher'],
        ])->assertCreated();

        Sanctum::actingAs($teacher);

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 1);

        $this->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.type', 'student_note')
            ->assertJsonPath('data.0.title', 'Нова нотатка про студента');
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::findOrCreate($roleName);
        $user = User::factory()->create();
        $user->assignRole($roleName);

        return $user;
    }
}
