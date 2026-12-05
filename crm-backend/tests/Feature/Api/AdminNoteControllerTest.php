<?php

namespace Tests\Feature\Api;

use App\Models\AdminNote;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminNoteControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_list_update_and_delete_note(): void
    {
        $admin = $this->createUserWithRole('admin');
        $otherAdmin = $this->createUserWithRole('admin');

        Sanctum::actingAs($admin);

        $create = $this->postJson('/api/admin/notes', [
            'title' => 'Weekly sync',
            'body' => 'Discuss enrollment changes.',
            'type' => 'task',
            'color' => '#3B82F6',
            'is_pinned' => true,
            'tagged_admin_ids' => [$otherAdmin->id],
        ]);

        $create->assertCreated()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.title', 'Weekly sync')
            ->assertJsonPath('data.type', 'task')
            ->assertJsonPath('data.is_pinned', true)
            ->assertJsonCount(1, 'data.tagged_admins');

        $noteId = $create->json('data.id');

        $this->getJson('/api/admin/notes?scope=all')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.data.0.id', $noteId);

        $this->patchJson("/api/admin/notes/{$noteId}", [
            'title' => 'Updated sync',
            'body' => 'New details.',
            'type' => 'info',
            'tagged_admin_ids' => [],
        ])->assertOk()
            ->assertJsonPath('data.title', 'Updated sync')
            ->assertJsonPath('data.type', 'info')
            ->assertJsonCount(0, 'data.tagged_admins');

        $this->deleteJson("/api/admin/notes/{$noteId}")
            ->assertOk()
            ->assertJsonPath('status', 'success');

        $this->assertSoftDeleted('admin_notes', ['id' => $noteId]);
    }

    public function test_for_me_scope_returns_created_and_tagged_notes(): void
    {
        $admin = $this->createUserWithRole('admin');
        $otherAdmin = $this->createUserWithRole('admin');

        $visible = AdminNote::create([
            'title' => 'Tagged',
            'body' => 'For other admin',
            'type' => 'info',
            'created_by' => $admin->id,
        ]);
        $visible->taggedAdmins()->attach($otherAdmin->id);

        AdminNote::create([
            'title' => 'Hidden',
            'body' => 'Not for other admin',
            'type' => 'info',
            'created_by' => $admin->id,
        ]);

        Sanctum::actingAs($otherAdmin);

        $response = $this->getJson('/api/admin/notes?scope=for_me');

        $response->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(1, 'data.data')
            ->assertJsonPath('data.data.0.title', 'Tagged');
    }

    public function test_tagging_admin_creates_notification_for_other_admin(): void
    {
        $admin = $this->createUserWithRole('admin');
        $otherAdmin = $this->createUserWithRole('admin');

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/notes', [
            'body' => 'Please review enrollment.',
            'type' => 'task',
            'tagged_admin_ids' => [$otherAdmin->id],
        ])->assertCreated();

        Sanctum::actingAs($otherAdmin);

        $this->getJson('/api/admin/note-notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 1);

        $this->getJson('/api/admin/note-notifications')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.note.body', 'Please review enrollment.');
    }

    public function test_teacher_cannot_access_admin_notes(): void
    {
        $teacher = $this->createUserWithRole('teacher');

        Sanctum::actingAs($teacher);

        $this->getJson('/api/admin/notes')->assertForbidden();
    }

    public function test_manager_can_list_and_create_admin_notes(): void
    {
        $manager = $this->createUserWithRole('manager');

        Sanctum::actingAs($manager);

        $this->getJson('/api/admin/notes')
            ->assertOk()
            ->assertJsonPath('status', 'success');

        $this->postJson('/api/admin/notes', [
            'body' => 'Manager note',
            'type' => 'info',
        ])->assertCreated()
            ->assertJsonPath('data.body', 'Manager note');
    }

    public function test_admin_can_fetch_notes_count(): void
    {
        $admin = $this->createUserWithRole('admin');

        AdminNote::create([
            'body' => 'First note',
            'type' => 'info',
            'created_by' => $admin->id,
        ]);

        AdminNote::create([
            'body' => 'Second note',
            'type' => 'task',
            'created_by' => $admin->id,
        ]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/notes/count')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.count', 2);
    }

    public function test_admin_can_create_note_with_audience_roles_and_users(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/notes', [
            'body' => 'For teachers only',
            'type' => 'info',
            'audience_roles' => ['teacher'],
            'audience_user_ids' => [$teacher->id],
        ])->assertCreated()
            ->assertJsonPath('data.audience_roles', ['teacher'])
            ->assertJsonPath('data.audience_user_ids', [$teacher->id]);

        $this->getJson('/api/admin/note-recipients/search?q='.$teacher->name.'&roles[]=teacher')
            ->assertOk()
            ->assertJsonPath('data.0.id', $teacher->id);
    }

    public function test_teacher_receives_notification_when_note_targets_teacher_role(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/notes', [
            'body' => 'For all teachers',
            'type' => 'info',
            'audience_roles' => ['teacher'],
        ])->assertCreated();

        $this->assertDatabaseHas('admin_note_notifications', [
            'user_id' => $teacher->id,
        ]);

        Sanctum::actingAs($teacher);

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 1);

        $this->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.type', 'note');
    }

    public function test_teachers_receive_notification_for_open_audience_admin_note(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/notes', [
            'body' => 'Загальне оголошення',
            'type' => 'info',
        ])->assertCreated();

        Sanctum::actingAs($teacher);

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 1);

        $this->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.type', 'note')
            ->assertJsonPath('data.0.title', 'Загальне оголошення');
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'manager', 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->assignRole($roleName);

        return $user;
    }
}
