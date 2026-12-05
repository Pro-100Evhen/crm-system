<?php

namespace Tests\Feature\Api;

use App\Models\Group;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminGroupArchiveTest extends TestCase
{
    use RefreshDatabase;

    public function test_finished_group_is_auto_archived_on_update(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'active',
        ]);

        Sanctum::actingAs($teacher);

        $this->patchJson("/api/teacher/groups/{$group->id}", [
            'status' => 'finished',
        ])->assertOk();

        $group->refresh();
        $this->assertSame('finished', $group->status);
        $this->assertNotNull($group->archived_at);
    }

    public function test_archived_groups_hidden_from_teacher_list(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'finished',
            'archived_at' => now(),
        ]);
        $active = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'active',
        ]);

        Sanctum::actingAs($teacher);

        $this->getJson('/api/teacher/groups')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $active->id);
    }

    public function test_admin_can_list_archived_groups_and_restore(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'finished',
            'archived_at' => now()->subDay(),
        ]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/groups?archived=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $group->id);

        $this->postJson("/api/admin/groups/{$group->id}/restore")
            ->assertOk()
            ->assertJsonPath('data.status', 'active');

        $group->refresh();
        $this->assertNull($group->archived_at);
        $this->assertSame('active', $group->status);
    }

    public function test_admin_can_archive_active_group_and_restore_again(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'active',
        ]);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/groups/{$group->id}/archive")
            ->assertOk()
            ->assertJsonPath('data.status', 'finished');

        $group->refresh();
        $this->assertNotNull($group->archived_at);
        $this->assertSame('finished', $group->status);

        $this->postJson("/api/admin/groups/{$group->id}/restore")
            ->assertOk()
            ->assertJsonPath('data.status', 'active');

        $group->refresh();
        $this->assertNull($group->archived_at);
        $this->assertSame('active', $group->status);

        $this->postJson("/api/admin/groups/{$group->id}/archive")
            ->assertOk();

        $group->refresh();
        $this->assertNotNull($group->archived_at);
        $this->assertSame('finished', $group->status);
    }

    public function test_admin_cannot_archive_group_twice(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'finished',
            'archived_at' => now(),
        ]);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/groups/{$group->id}/archive")
            ->assertStatus(422);
    }

    public function test_admin_can_delete_active_group(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'active',
        ]);

        Sanctum::actingAs($admin);

        $this->deleteJson("/api/admin/groups/{$group->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Групу видалено');

        $this->assertDatabaseMissing('groups', ['id' => $group->id]);
    }

    public function test_admin_can_delete_archived_group(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'finished',
            'archived_at' => now(),
        ]);

        Sanctum::actingAs($admin);

        $this->deleteJson("/api/admin/groups/{$group->id}")
            ->assertOk();

        $this->getJson('/api/admin/groups?archived=1')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_admin_users_payload_excludes_archived_groups(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'finished',
            'archived_at' => now(),
        ]);
        $active = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'active',
        ]);

        Sanctum::actingAs($admin);

        $response = $this->getJson('/api/admin/users')->assertOk();
        $teacherRow = collect($response->json('data'))->firstWhere('id', $teacher->id);

        $this->assertNotNull($teacherRow);
        $this->assertCount(1, $teacherRow['groups']);
        $this->assertSame($active->id, $teacherRow['groups'][0]['id']);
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
