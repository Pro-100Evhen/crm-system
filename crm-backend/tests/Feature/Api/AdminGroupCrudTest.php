<?php

namespace Tests\Feature\Api;

use App\Models\Group;
use App\Models\User;
use App\Support\ChatKinds;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminGroupCrudTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_group_with_students(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $students = StudentFactory::new()->count(3)->create();

        Sanctum::actingAs($admin);

        $response = $this->postJson('/api/admin/groups', [
            'name' => 'Spanish A2',
            'teacher_id' => $teacher->id,
            'max_students' => 3,
            'status' => 'pending',
            'student_ids' => $students->pluck('id')->all(),
        ]);

        $response->assertCreated()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.name', 'Spanish A2')
            ->assertJsonPath('data.status', 'pending');

        $this->assertDatabaseHas('groups', [
            'name' => 'Spanish A2',
            'teacher_id' => $teacher->id,
        ]);

        $groupId = $response->json('data.id');
        foreach ($students as $student) {
            $this->assertDatabaseHas('group_student', [
                'group_id' => $groupId,
                'student_id' => $student->id,
            ]);
        }
    }

    public function test_admin_cannot_create_group_with_duplicate_name(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        Group::factory()->create([
            'name' => 'English A1',
            'teacher_id' => $teacher->id,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/groups', [
            'name' => 'English A1',
            'teacher_id' => $teacher->id,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);
    }

    public function test_admin_cannot_set_active_without_full_roster(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $students = StudentFactory::new()->count(2)->create();

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/groups', [
            'name' => 'German B1',
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => 'active',
            'student_ids' => $students->pluck('id')->all(),
        ])->assertUnprocessable();
    }

    public function test_admin_cannot_create_group_with_non_student_ids(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/groups', [
            'name' => 'Invalid Roster',
            'teacher_id' => $teacher->id,
            'student_ids' => [$teacher->id],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['student_ids.0']);
    }

    public function test_admin_cannot_update_group_with_non_student_ids(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        $group = Group::factory()->create([
            'name' => 'Group Gamma',
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => 'pending',
        ]);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/groups/{$group->id}", [
            'student_ids' => [$teacher->id],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['student_ids.0']);
    }

    public function test_admin_can_show_and_update_group(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $newTeacher = $this->createUserWithRole('teacher');
        $students = StudentFactory::new()->count(2)->create();

        $group = Group::factory()->create([
            'name' => 'French A1',
            'teacher_id' => $teacher->id,
            'max_students' => 2,
            'status' => 'pending',
        ]);
        $group->students()->attach($students->pluck('id'));

        Sanctum::actingAs($admin);

        $this->getJson("/api/admin/groups/{$group->id}")
            ->assertOk()
            ->assertJsonPath('data.name', 'French A1')
            ->assertJsonPath('data.students_count', 2);

        $this->patchJson("/api/admin/groups/{$group->id}", [
            'name' => 'French A1 Updated',
            'teacher_id' => $newTeacher->id,
            'status' => 'active',
        ])->assertOk()
            ->assertJsonPath('data.name', 'French A1 Updated')
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.teacher.id', $newTeacher->id);
    }

    public function test_admin_cannot_update_archived_group(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'archived_at' => now(),
            'status' => 'finished',
        ]);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/groups/{$group->id}", [
            'name' => 'Should Fail',
        ])->assertForbidden();
    }

    public function test_student_stays_in_other_groups_after_sync(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $student = StudentFactory::new()->create();

        $groupA = Group::factory()->create([
            'name' => 'Group Alpha',
            'teacher_id' => $teacher->id,
            'max_students' => 1,
        ]);
        $groupB = Group::factory()->create([
            'name' => 'Group Beta',
            'teacher_id' => $teacher->id,
            'max_students' => 1,
            'status' => 'pending',
        ]);

        $groupA->students()->attach($student->id);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/groups/{$groupB->id}", [
            'student_ids' => [$student->id],
        ])->assertOk();

        $this->assertDatabaseHas('group_student', [
            'group_id' => $groupA->id,
            'student_id' => $student->id,
        ]);
        $this->assertDatabaseHas('group_student', [
            'group_id' => $groupB->id,
            'student_id' => $student->id,
        ]);
    }

    public function test_admin_group_update_syncs_class_chat_members(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $studentA = StudentFactory::new()->create();
        $studentB = StudentFactory::new()->create();

        $group = Group::factory()->active()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 2,
        ]);
        $group->students()->attach($studentA->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);

        Sanctum::actingAs($teacher);
        $classChatId = $this->postJson("/api/groups/{$group->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/groups/{$group->id}", [
            'student_ids' => [$studentB->id],
        ])->assertOk();

        $this->assertDatabaseMissing('chat_user', [
            'chat_id' => $classChatId,
            'user_id' => $studentA->id,
            'left_at' => null,
        ]);

        $this->assertDatabaseHas('chat_user', [
            'chat_id' => $classChatId,
            'user_id' => $studentB->id,
            'left_at' => null,
            'source' => 'roster_sync',
        ]);

        $this->assertDatabaseHas('chats', [
            'parent_chat_id' => $classChatId,
            'topic_slug' => 'homework-'.$studentB->id,
            'topic_type' => ChatKinds::TOPIC_HOMEWORK_PERSONAL,
        ]);

        $this->assertDatabaseMissing('chats', [
            'parent_chat_id' => $classChatId,
            'topic_slug' => 'homework-'.$studentA->id,
            'topic_type' => ChatKinds::TOPIC_HOMEWORK_PERSONAL,
        ]);
    }

    public function test_roster_archive_and_transfer_sync_class_chat_members(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $studentToArchive = StudentFactory::new()->create();
        $studentToTransfer = StudentFactory::new()->create();

        $fromGroup = Group::factory()->active()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 3,
        ]);
        $toGroup = Group::factory()->active()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 3,
        ]);
        $fromGroup->students()->attach($studentToArchive->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);
        $fromGroup->students()->attach($studentToTransfer->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);

        Sanctum::actingAs($teacher);
        $fromClassChatId = $this->postJson("/api/groups/{$fromGroup->id}/class-chat")
            ->assertCreated()
            ->json('data.id');
        $toClassChatId = $this->postJson("/api/groups/{$toGroup->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/groups/{$fromGroup->id}/students/{$studentToArchive->id}/archive")
            ->assertOk();

        $this->assertDatabaseMissing('chat_user', [
            'chat_id' => $fromClassChatId,
            'user_id' => $studentToArchive->id,
            'left_at' => null,
        ]);

        $this->postJson("/api/admin/groups/{$fromGroup->id}/students/{$studentToTransfer->id}/transfer", [
            'to_group_id' => $toGroup->id,
        ])->assertOk();

        $this->assertDatabaseMissing('chat_user', [
            'chat_id' => $fromClassChatId,
            'user_id' => $studentToTransfer->id,
            'left_at' => null,
        ]);

        $this->assertDatabaseHas('chat_user', [
            'chat_id' => $toClassChatId,
            'user_id' => $studentToTransfer->id,
            'left_at' => null,
        ]);

        $this->assertDatabaseMissing('chats', [
            'parent_chat_id' => $fromClassChatId,
            'topic_slug' => 'homework-'.$studentToArchive->id,
            'topic_type' => ChatKinds::TOPIC_HOMEWORK_PERSONAL,
        ]);

        $this->assertDatabaseMissing('chats', [
            'parent_chat_id' => $fromClassChatId,
            'topic_slug' => 'homework-'.$studentToTransfer->id,
            'topic_type' => ChatKinds::TOPIC_HOMEWORK_PERSONAL,
        ]);

        $this->assertDatabaseHas('chats', [
            'parent_chat_id' => $toClassChatId,
            'topic_slug' => 'homework-'.$studentToTransfer->id,
            'topic_type' => ChatKinds::TOPIC_HOMEWORK_PERSONAL,
        ]);
    }

    private function createUserWithRole(string $role): User
    {
        Role::findOrCreate($role, 'web');

        $user = User::factory()->create();
        $user->assignRole($role);

        return $user;
    }
}
