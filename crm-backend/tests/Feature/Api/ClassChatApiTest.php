<?php

namespace Tests\Feature\Api;

use App\Models\Chat;
use App\Models\Group;
use App\Models\User;
use App\Support\ChatKinds;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ClassChatApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_teacher_can_create_class_chat_with_default_topics_and_roster(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $student = User::factory()->create();
        $student->assignRole(Role::firstOrCreate(['name' => 'student', 'guard_name' => 'web']));

        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $group->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);

        Sanctum::actingAs($teacher);

        $response = $this->postJson("/api/groups/{$group->id}/class-chat");

        $response->assertCreated()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.kind', ChatKinds::CLASS_ROOM);

        $classChatId = $response->json('data.id');

        $this->assertDatabaseHas('chats', [
            'id' => $classChatId,
            'group_id' => $group->id,
            'kind' => ChatKinds::CLASS_ROOM,
        ]);

        $this->assertSame(5, Chat::query()->where('parent_chat_id', $classChatId)->count());

        $this->assertDatabaseHas('chats', [
            'parent_chat_id' => $classChatId,
            'topic_slug' => 'lessons',
            'topic_type' => ChatKinds::TOPIC_LESSONS,
        ]);

        $lessonsTopicId = Chat::query()
            ->where('parent_chat_id', $classChatId)
            ->where('topic_slug', 'lessons')
            ->value('id');

        $this->assertNotNull($lessonsTopicId);
        $this->assertDatabaseHas('messages', [
            'chat_id' => $lessonsTopicId,
        ]);

        $this->assertDatabaseHas('chats', [
            'parent_chat_id' => $classChatId,
            'topic_slug' => 'video',
            'topic_type' => ChatKinds::TOPIC_VIDEO,
        ]);

        $this->assertDatabaseHas('chats', [
            'parent_chat_id' => $classChatId,
            'topic_slug' => 'homework-'.$student->id,
            'topic_type' => ChatKinds::TOPIC_HOMEWORK_PERSONAL,
            'student_id' => $student->id,
        ]);
    }

    public function test_student_cannot_see_other_student_homework_topic(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $studentA = User::factory()->create(['name' => 'Student A']);
        $studentB = User::factory()->create(['name' => 'Student B']);
        $studentA->assignRole(Role::firstOrCreate(['name' => 'student', 'guard_name' => 'web']));
        $studentB->assignRole(Role::firstOrCreate(['name' => 'student', 'guard_name' => 'web']));

        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $group->students()->attach($studentA->id, ['grade' => 0, 'membership_status' => 'active']);
        $group->students()->attach($studentB->id, ['grade' => 0, 'membership_status' => 'active']);

        Sanctum::actingAs($teacher);
        $classChatId = $this->postJson("/api/groups/{$group->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        Sanctum::actingAs($studentA);
        $topicSlugs = collect($this->getJson("/api/chats/{$classChatId}/topics")->json('data'))
            ->pluck('topic_slug')
            ->all();

        $this->assertContains('general', $topicSlugs);
        $this->assertContains('video', $topicSlugs);
        $this->assertContains('homework-'.$studentA->id, $topicSlugs);
        $this->assertNotContains('homework-'.$studentB->id, $topicSlugs);
    }

    public function test_admin_is_silent_observer_and_cannot_send_messages(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $admin = $this->createUserWithRole('admin');

        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);

        Sanctum::actingAs($teacher);
        $classChatId = $this->postJson("/api/groups/{$group->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        $topicId = Chat::query()
            ->where('parent_chat_id', $classChatId)
            ->where('topic_slug', 'general')
            ->value('id');

        $this->assertDatabaseHas('chat_user', [
            'chat_id' => $topicId,
            'user_id' => $admin->id,
            'is_silent' => true,
            'role' => 'observer',
        ]);

        Sanctum::actingAs($admin);

        $this->getJson("/api/chats/{$topicId}/messages")->assertOk();

        $this->postJson("/api/chats/{$topicId}/messages", [
            'message' => 'secret admin message',
            'type' => 'text',
        ])->assertForbidden();
    }

    public function test_admin_can_open_existing_class_chat_and_get_lessons_topic(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $admin = $this->createUserWithRole('admin');
        $student = User::factory()->create();
        $student->assignRole(Role::firstOrCreate(['name' => 'student', 'guard_name' => 'web']));

        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $group->students()->attach($student->id, ['grade' => 0, 'membership_status' => 'active']);

        Sanctum::actingAs($teacher);
        $classChatId = $this->postJson("/api/groups/{$group->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        Chat::query()
            ->where('parent_chat_id', $classChatId)
            ->where('topic_slug', 'lessons')
            ->delete();

        Sanctum::actingAs($admin);

        $response = $this->postJson("/api/groups/{$group->id}/class-chat");

        $response->assertCreated()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.id', $classChatId);

        $lessonsTopicId = Chat::query()
            ->where('parent_chat_id', $classChatId)
            ->where('topic_slug', 'lessons')
            ->value('id');

        $this->assertNotNull($lessonsTopicId);
        $this->assertDatabaseHas('messages', [
            'chat_id' => $lessonsTopicId,
            'user_id' => $teacher->id,
        ]);

        $this->assertDatabaseHas('chat_user', [
            'chat_id' => $classChatId,
            'user_id' => $admin->id,
            'is_silent' => true,
            'role' => 'observer',
        ]);

        $this->getJson("/api/chats/{$classChatId}/topics")->assertOk();
    }

    public function test_topics_include_group_default_lesson_url(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->active()->create([
            'teacher_id' => $teacher->id,
            'default_lesson_url' => 'https://zoom.us/j/persisted-room',
        ]);

        Sanctum::actingAs($teacher);
        $classChatId = $this->postJson("/api/groups/{$group->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        $response = $this->getJson("/api/chats/{$classChatId}/topics")->assertOk();

        $lessonsTopic = collect($response->json('data'))
            ->firstWhere('topic_slug', 'lessons');

        $this->assertNotNull($lessonsTopic);
        $this->assertSame(
            'https://zoom.us/j/persisted-room',
            $lessonsTopic['group']['default_lesson_url'] ?? null,
        );
    }

    public function test_teacher_can_rename_and_delete_custom_topic(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);

        Sanctum::actingAs($teacher);
        $classChatId = $this->postJson("/api/groups/{$group->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        $create = $this->postJson("/api/chats/{$classChatId}/topics", [
            'title' => 'Екзамен',
        ])->assertCreated();

        $topicId = $create->json('data.id');

        $this->patchJson("/api/chats/{$topicId}/topic", ['title' => 'Підсумковий тест'])
            ->assertOk()
            ->assertJsonPath('data.title', 'Підсумковий тест');

        $this->deleteJson("/api/chats/{$topicId}/topic")->assertOk();

        $this->assertDatabaseMissing('chats', ['id' => $topicId]);
    }

    public function test_teacher_can_rename_and_delete_system_topic(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);

        Sanctum::actingAs($teacher);
        $classChatId = $this->postJson("/api/groups/{$group->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        $theoryTopicId = Chat::query()
            ->where('parent_chat_id', $classChatId)
            ->where('topic_slug', 'theory')
            ->value('id');

        $this->patchJson("/api/chats/{$theoryTopicId}/topic", ['title' => 'Матеріали'])
            ->assertOk()
            ->assertJsonPath('data.title', 'Матеріали');

        $this->deleteJson("/api/chats/{$theoryTopicId}/topic")->assertOk();

        $this->assertDatabaseMissing('chats', ['id' => $theoryTopicId]);
    }

    public function test_cannot_delete_last_shared_topic(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);

        Sanctum::actingAs($teacher);
        $classChatId = $this->postJson("/api/groups/{$group->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        $sharedTopicIds = Chat::query()
            ->where('parent_chat_id', $classChatId)
            ->where('topic_type', '!=', ChatKinds::TOPIC_HOMEWORK_PERSONAL)
            ->pluck('id');

        foreach ($sharedTopicIds->slice(0, -1) as $topicId) {
            $this->deleteJson("/api/chats/{$topicId}/topic")->assertOk();
        }

        $lastTopicId = $sharedTopicIds->last();

        $this->deleteJson("/api/chats/{$lastTopicId}/topic")
            ->assertStatus(422);
    }

    public function test_admin_can_rename_and_delete_system_topic(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $admin = $this->createUserWithRole('admin');
        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);

        Sanctum::actingAs($teacher);
        $classChatId = $this->postJson("/api/groups/{$group->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        $videoTopicId = Chat::query()
            ->where('parent_chat_id', $classChatId)
            ->where('topic_slug', 'video')
            ->value('id');

        Sanctum::actingAs($admin);

        $this->patchJson("/api/chats/{$videoTopicId}/topic", ['title' => 'Записи уроків'])
            ->assertOk()
            ->assertJsonPath('data.title', 'Записи уроків');

        $this->deleteJson("/api/chats/{$videoTopicId}/topic")->assertOk();

        $this->assertDatabaseMissing('chats', ['id' => $videoTopicId]);
    }

    public function test_video_upload_in_video_topic(): void
    {
        Storage::fake('public');

        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);

        Sanctum::actingAs($teacher);
        $classChatId = $this->postJson("/api/groups/{$group->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        $videoTopicId = Chat::query()
            ->where('parent_chat_id', $classChatId)
            ->where('topic_slug', 'video')
            ->value('id');

        $file = UploadedFile::fake()->create('lesson.mp4', 1024, 'video/mp4');

        $this->post("/api/chats/{$videoTopicId}/messages/media", [
            'file' => $file,
            'message' => 'Урок 1',
        ])->assertCreated()
            ->assertJsonPath('data.type', 'video')
            ->assertJsonPath('data.message', 'Урок 1');
    }

    public function test_student_can_upload_archive_to_personal_homework_topic(): void
    {
        Storage::fake('public');

        $teacher = $this->createUserWithRole('teacher');
        $student = User::factory()->create();
        $student->assignRole(Role::firstOrCreate(['name' => 'student', 'guard_name' => 'web']));

        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $group->students()->attach($student->id, ['grade' => 0, 'membership_status' => 'active']);

        Sanctum::actingAs($teacher);
        $classChatId = $this->postJson("/api/groups/{$group->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        $homeworkTopicId = Chat::query()
            ->where('parent_chat_id', $classChatId)
            ->where('student_id', $student->id)
            ->where('topic_type', ChatKinds::TOPIC_HOMEWORK_PERSONAL)
            ->value('id');

        Sanctum::actingAs($student);

        $file = UploadedFile::fake()->create('homework.rar', 256, 'application/vnd.rar');

        $this->post("/api/chats/{$homeworkTopicId}/messages/media", [
            'file' => $file,
        ])->assertCreated()
            ->assertJsonPath('data.type', 'file')
            ->assertJsonPath('data.file_name', 'homework.rar');
    }

    public function test_student_cannot_upload_executable_to_homework_topic(): void
    {
        Storage::fake('public');

        $teacher = $this->createUserWithRole('teacher');
        $student = User::factory()->create();
        $student->assignRole(Role::firstOrCreate(['name' => 'student', 'guard_name' => 'web']));

        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $group->students()->attach($student->id, ['grade' => 0, 'membership_status' => 'active']);

        Sanctum::actingAs($teacher);
        $classChatId = $this->postJson("/api/groups/{$group->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        $homeworkTopicId = Chat::query()
            ->where('parent_chat_id', $classChatId)
            ->where('student_id', $student->id)
            ->where('topic_type', ChatKinds::TOPIC_HOMEWORK_PERSONAL)
            ->value('id');

        Sanctum::actingAs($student);

        $file = UploadedFile::fake()->create('virus.exe', 64, 'application/octet-stream');

        $this->post("/api/chats/{$homeworkTopicId}/messages/media", [
            'file' => $file,
        ])->assertStatus(422);
    }

    public function test_admin_silent_observer_can_create_custom_topic(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $admin = $this->createUserWithRole('admin');

        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);

        Sanctum::actingAs($teacher);
        $classChatId = $this->postJson("/api/groups/{$group->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        Sanctum::actingAs($admin);

        $this->postJson("/api/chats/{$classChatId}/topics", [
            'title' => 'Матеріали',
        ])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Матеріали');
    }

    public function test_admin_can_toggle_staff_participation_and_send_messages(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $admin = $this->createUserWithRole('admin');

        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);

        Sanctum::actingAs($teacher);
        $classChatId = $this->postJson("/api/groups/{$group->id}/class-chat")
            ->assertCreated()
            ->json('data.id');

        $topicId = Chat::query()
            ->where('parent_chat_id', $classChatId)
            ->where('topic_slug', 'general')
            ->value('id');

        Sanctum::actingAs($admin);

        $this->postJson("/api/chats/{$topicId}/messages", [
            'message' => 'blocked',
            'type' => 'text',
        ])->assertForbidden();

        $this->patchJson("/api/chats/{$classChatId}/staff-participation", [
            'participate' => true,
        ])
            ->assertOk()
            ->assertJsonPath('data.participate', true);

        $this->assertDatabaseHas('chat_user', [
            'chat_id' => $topicId,
            'user_id' => $admin->id,
            'is_silent' => false,
            'role' => 'member',
            'source' => 'staff_participant',
        ]);

        $this->postJson("/api/chats/{$topicId}/messages", [
            'message' => 'hello from admin',
            'type' => 'text',
        ])->assertCreated()
            ->assertJsonPath('data.message', 'hello from admin');

        $this->patchJson("/api/chats/{$classChatId}/staff-participation", [
            'participate' => false,
        ])
            ->assertOk()
            ->assertJsonPath('data.participate', false);

        $this->assertDatabaseHas('chat_user', [
            'chat_id' => $topicId,
            'user_id' => $admin->id,
            'is_silent' => true,
            'role' => 'observer',
        ]);

        $this->postJson("/api/chats/{$topicId}/messages", [
            'message' => 'blocked again',
            'type' => 'text',
        ])->assertForbidden();
    }

    public function test_teacher_can_search_groups_for_class_chat(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $otherTeacher = $this->createUserWithRole('teacher');

        Group::factory()->active()->create([
            'teacher_id' => $teacher->id,
            'name' => 'Alpha Group',
        ]);
        Group::factory()->active()->create([
            'teacher_id' => $otherTeacher->id,
            'name' => 'Beta Group',
        ]);

        Sanctum::actingAs($teacher);

        $this->getJson('/api/class-chats/groups/search?q=Alpha')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Alpha Group');
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'manager', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'student', 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->assignRole($roleName);

        return $user;
    }
}
