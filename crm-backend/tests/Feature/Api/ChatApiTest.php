<?php

namespace Tests\Feature\Api;

use App\Models\Friendship;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ChatApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_private_chat_send_and_list_messages(): void
    {
        $admin = $this->createUserWithRole('admin');
        $peer = User::factory()->create();

        Sanctum::actingAs($admin);

        $create = $this->postJson('/api/chats', [
            'user_ids' => [$peer->id],
        ]);

        $create->assertCreated()
            ->assertJsonPath('status', 'success');

        $chatId = $create->json('data.id');
        $this->assertNotNull($chatId);

        $this->getJson('/api/chats')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(1, 'data.active');

        $this->postJson("/api/chats/{$chatId}/messages", [
            'message' => 'Привіт!',
            'type' => 'text',
        ])
            ->assertCreated()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.message', 'Привіт!');

        $this->getJson("/api/chats/{$chatId}/messages")
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(1, 'data.messages')
            ->assertJsonPath('data.messages.0.message', 'Привіт!');
    }

    public function test_private_chat_creation_returns_existing_chat(): void
    {
        $admin = $this->createUserWithRole('admin');
        $peer = User::factory()->create();

        Sanctum::actingAs($admin);

        $first = $this->postJson('/api/chats', ['user_ids' => [$peer->id]])->assertCreated();
        $chatId = $first->json('data.id');

        $this->postJson('/api/chats', ['user_ids' => [$peer->id]])
            ->assertOk()
            ->assertJsonPath('data.id', $chatId);
    }

    public function test_teacher_needs_friendship_to_start_private_chat(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $stranger = User::factory()->create();

        Sanctum::actingAs($teacher);

        $this->postJson('/api/chats', ['user_ids' => [$stranger->id]])
            ->assertUnprocessable();
    }

    public function test_teacher_can_chat_with_accepted_friend(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $friend = User::factory()->create();

        Friendship::create([
            'user_id' => $teacher->id,
            'friend_id' => $friend->id,
            'status' => Friendship::STATUS_ACCEPTED,
        ]);

        Sanctum::actingAs($teacher);

        $this->postJson('/api/chats', ['user_ids' => [$friend->id]])
            ->assertCreated();
    }

    public function test_admin_can_create_group_chat(): void
    {
        $admin = $this->createUserWithRole('admin');
        $userB = User::factory()->create();
        $userC = User::factory()->create();

        Sanctum::actingAs($admin);

        $this->postJson('/api/chats', [
            'user_ids' => [$userB->id, $userC->id],
            'title' => 'Team Alpha',
        ])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Team Alpha')
            ->assertJsonPath('data.is_group', true);
    }

    public function test_user_can_leave_and_rejoin_private_chat(): void
    {
        $admin = $this->createUserWithRole('admin');
        $peer = User::factory()->create();

        Sanctum::actingAs($admin);

        $chatId = $this->postJson('/api/chats', ['user_ids' => [$peer->id]])
            ->assertCreated()
            ->json('data.id');

        $this->postJson("/api/chats/{$chatId}/leave")
            ->assertOk()
            ->assertJsonPath('status', 'success');

        $this->getJson('/api/chats')
            ->assertOk()
            ->assertJsonCount(1, 'data.left');

        $this->postJson("/api/chats/{$chatId}/rejoin")
            ->assertOk()
            ->assertJsonPath('status', 'success');

        $this->getJson('/api/chats')
            ->assertOk()
            ->assertJsonCount(1, 'data.active');
    }

    public function test_group_owner_can_destroy_chat(): void
    {
        $admin = $this->createUserWithRole('admin');
        $peerB = User::factory()->create();
        $peerC = User::factory()->create();

        Sanctum::actingAs($admin);

        $chatId = $this->postJson('/api/chats', [
            'user_ids' => [$peerB->id, $peerC->id],
            'title' => 'To delete',
        ])
            ->assertCreated()
            ->json('data.id');

        $this->deleteJson("/api/chats/{$chatId}/destroy-group")
            ->assertOk()
            ->assertJsonPath('status', 'success');

        $this->assertDatabaseMissing('chats', ['id' => $chatId]);
    }

    public function test_non_owner_cannot_destroy_group_chat(): void
    {
        $owner = $this->createUserWithRole('admin');
        $member = User::factory()->create();
        $other = User::factory()->create();

        Sanctum::actingAs($owner);

        $chatId = $this->postJson('/api/chats', [
            'user_ids' => [$member->id, $other->id],
            'title' => 'Protected',
        ])
            ->assertCreated()
            ->json('data.id');

        Sanctum::actingAs($member);

        $this->deleteJson("/api/chats/{$chatId}/destroy-group")
            ->assertForbidden();

        $this->assertDatabaseHas('chats', ['id' => $chatId]);
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->assignRole($roleName);

        return $user;
    }
}
