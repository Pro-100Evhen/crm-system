<?php

namespace Tests\Feature\Api;

use App\Models\Group;
use App\Models\StudentNote;
use App\Models\User;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class StudentNoteControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_list_notes_grouped_by_type(): void
    {
        $admin = $this->createUserWithRole('admin');
        $student = StudentFactory::new()->create();

        StudentNote::query()->create([
            'student_id' => $student->id,
            'body' => 'Переведений з A1',
            'type' => 'info',
            'created_by' => $admin->id,
        ]);

        StudentNote::query()->create([
            'student_id' => $student->id,
            'body' => 'Перевірити оплату',
            'type' => 'alert',
            'created_by' => $admin->id,
        ]);

        Sanctum::actingAs($admin);

        $this->getJson("/api/students/{$student->id}/notes")
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.info.0.body', 'Переведений з A1')
            ->assertJsonPath('data.alert.0.body', 'Перевірити оплату')
            ->assertJsonPath('data.reminder', [])
            ->assertJsonPath('data.task', []);
    }

    public function test_teacher_can_create_note_for_own_group_student(): void
    {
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

        Sanctum::actingAs($teacher);

        $this->postJson("/api/students/{$student->id}/notes", [
            'body' => 'Потребує більше практики',
            'type' => 'task',
        ])->assertCreated()
            ->assertJsonPath('data.type', 'task');

        $this->assertDatabaseHas('student_notes', [
            'student_id' => $student->id,
            'body' => 'Потребує більше практики',
            'type' => 'task',
            'created_by' => $teacher->id,
        ]);
    }

    public function test_manager_can_create_note_for_student(): void
    {
        $manager = $this->createUserWithRole('manager');
        $student = StudentFactory::new()->create();

        Sanctum::actingAs($manager);

        $this->postJson("/api/students/{$student->id}/notes", [
            'body' => 'Передзвонити батькам',
            'type' => 'reminder',
        ])->assertCreated()
            ->assertJsonPath('data.body', 'Передзвонити батькам');

        $this->assertDatabaseHas('student_notes', [
            'student_id' => $student->id,
            'created_by' => $manager->id,
        ]);
    }

    public function test_teacher_cannot_edit_other_users_note(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $admin = $this->createUserWithRole('admin');
        $student = StudentFactory::new()->create();

        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $group->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);

        $note = StudentNote::query()->create([
            'student_id' => $student->id,
            'body' => 'Адмінська нотатка',
            'type' => 'info',
            'created_by' => $admin->id,
        ]);

        Sanctum::actingAs($teacher);

        $this->patchJson("/api/students/{$student->id}/notes/{$note->id}", [
            'body' => 'Спроба змінити',
        ])->assertForbidden();
    }

    public function test_notes_are_same_for_student_in_multiple_groups(): void
    {
        $admin = $this->createUserWithRole('admin');
        $student = StudentFactory::new()->create();

        $groupA = Group::factory()->create(['status' => Group::STATUS_ACTIVE]);
        $groupB = Group::factory()->create(['status' => Group::STATUS_ACTIVE]);

        $groupA->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);
        $groupB->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);

        StudentNote::query()->create([
            'student_id' => $student->id,
            'body' => 'Переведений з A1',
            'type' => 'info',
            'created_by' => $admin->id,
        ]);

        Sanctum::actingAs($admin);

        $this->getJson("/api/students/{$student->id}/notes")
            ->assertOk()
            ->assertJsonPath('data.info.0.body', 'Переведений з A1');

        $this->getJson("/api/students/{$student->id}/notes")
            ->assertOk()
            ->assertJsonPath('data.info.0.body', 'Переведений з A1');
    }

    public function test_teacher_can_view_notes_when_student_in_multiple_groups(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $otherTeacher = $this->createUserWithRole('teacher');
        $student = StudentFactory::new()->create();

        $ownedGroup = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => Group::STATUS_ACTIVE,
        ]);
        $foreignGroup = Group::factory()->create([
            'teacher_id' => $otherTeacher->id,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $ownedGroup->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);
        $foreignGroup->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);

        StudentNote::query()->create([
            'student_id' => $student->id,
            'body' => 'Спільна нотатка',
            'type' => 'info',
            'created_by' => $teacher->id,
        ]);

        Sanctum::actingAs($teacher);

        $this->getJson("/api/students/{$student->id}/notes")
            ->assertOk()
            ->assertJsonPath('data.info.0.body', 'Спільна нотатка');
    }

    public function test_cannot_access_note_belonging_to_another_student(): void
    {
        $admin = $this->createUserWithRole('admin');
        $studentA = StudentFactory::new()->create();
        $studentB = StudentFactory::new()->create();

        $note = StudentNote::query()->create([
            'student_id' => $studentA->id,
            'body' => 'Нотатка A',
            'type' => 'info',
            'created_by' => $admin->id,
        ]);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/students/{$studentB->id}/notes/{$note->id}", [
            'body' => 'Спроба підміни',
        ])->assertNotFound();
    }

    public function test_legacy_additional_info_is_migrated_on_first_list(): void
    {
        $admin = $this->createUserWithRole('admin');
        $student = StudentFactory::new()->create([
            'additional_info' => 'Старе поле additional_info',
        ]);

        Sanctum::actingAs($admin);

        $this->getJson("/api/students/{$student->id}/notes")
            ->assertOk()
            ->assertJsonPath('data.info.0.body', 'Старе поле additional_info');

        $this->assertDatabaseHas('student_notes', [
            'student_id' => $student->id,
            'body' => 'Старе поле additional_info',
            'type' => 'info',
        ]);
    }

    public function test_legacy_migration_is_idempotent(): void
    {
        $admin = $this->createUserWithRole('admin');
        $student = StudentFactory::new()->create([
            'additional_info' => 'Єдиний запис',
        ]);

        Sanctum::actingAs($admin);

        $this->getJson("/api/students/{$student->id}/notes")->assertOk();
        $this->getJson("/api/students/{$student->id}/notes")->assertOk();

        $this->assertDatabaseCount('student_notes', 1);
    }

    public function test_teacher_cannot_view_foreign_student_notes(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $otherTeacher = $this->createUserWithRole('teacher');
        $student = StudentFactory::new()->create();

        $foreignGroup = Group::factory()->create([
            'teacher_id' => $otherTeacher->id,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $foreignGroup->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);

        Sanctum::actingAs($teacher);

        $this->getJson("/api/students/{$student->id}/notes")->assertForbidden();
    }

    public function test_teacher_cannot_delete_other_users_note(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $admin = $this->createUserWithRole('admin');
        $student = StudentFactory::new()->create();

        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $group->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);

        $note = StudentNote::query()->create([
            'student_id' => $student->id,
            'body' => 'Адмінська нотатка',
            'type' => 'info',
            'created_by' => $admin->id,
        ]);

        Sanctum::actingAs($teacher);

        $this->deleteJson("/api/students/{$student->id}/notes/{$note->id}")
            ->assertForbidden();
    }

    public function test_admin_can_delete_any_note(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $student = StudentFactory::new()->create();

        $note = StudentNote::query()->create([
            'student_id' => $student->id,
            'body' => 'Викладацька нотатка',
            'type' => 'task',
            'created_by' => $teacher->id,
        ]);

        Sanctum::actingAs($admin);

        $this->deleteJson("/api/students/{$student->id}/notes/{$note->id}")
            ->assertOk()
            ->assertJsonPath('status', 'success');

        $this->assertSoftDeleted('student_notes', ['id' => $note->id]);
    }

    public function test_create_rejects_whitespace_only_body(): void
    {
        $admin = $this->createUserWithRole('admin');
        $student = StudentFactory::new()->create();

        Sanctum::actingAs($admin);

        $this->postJson("/api/students/{$student->id}/notes", [
            'body' => '   ',
            'type' => 'info',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['body']);
    }

    public function test_teacher_sees_only_notes_visible_by_audience(): void
    {
        $teacherOne = $this->createUserWithRole('teacher');
        $teacherTwo = $this->createUserWithRole('teacher');
        $student = StudentFactory::new()->create();

        foreach ([$teacherOne, $teacherTwo] as $teacher) {
            $group = Group::factory()->create([
                'teacher_id' => $teacher->id,
                'status' => Group::STATUS_ACTIVE,
            ]);

            $group->students()->attach($student->id, [
                'grade' => 0,
                'membership_status' => 'active',
            ]);
        }

        StudentNote::query()->create([
            'student_id' => $student->id,
            'body' => 'Для teacherOne',
            'type' => 'info',
            'is_active' => true,
            'audience_roles' => [],
            'audience_user_ids' => [$teacherOne->id],
            'created_by' => $teacherOne->id,
        ]);

        $admin = $this->createUserWithRole('admin');

        StudentNote::query()->create([
            'student_id' => $student->id,
            'body' => 'Для teacherTwo',
            'type' => 'alert',
            'is_active' => true,
            'audience_roles' => [],
            'audience_user_ids' => [$teacherTwo->id],
            'created_by' => $admin->id,
        ]);

        Sanctum::actingAs($teacherOne);

        $this->getJson("/api/students/{$student->id}/notes")
            ->assertOk()
            ->assertJsonPath('data.info.0.body', 'Для teacherOne')
            ->assertJsonPath('data.alert', [])
            ->assertJsonPath('meta.active_count', 1);

        Sanctum::actingAs($teacherTwo);

        $this->getJson("/api/students/{$student->id}/notes")
            ->assertOk()
            ->assertJsonPath('data.info', [])
            ->assertJsonPath('data.alert.0.body', 'Для teacherTwo')
            ->assertJsonPath('meta.active_count', 1);
    }

    public function test_note_targeted_to_specific_user_is_visible_only_to_them(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacherOne = $this->createUserWithRole('teacher');
        $teacherTwo = $this->createUserWithRole('teacher');
        $student = StudentFactory::new()->create();

        foreach ([$teacherOne, $teacherTwo] as $teacher) {
            $group = Group::factory()->create([
                'teacher_id' => $teacher->id,
                'status' => Group::STATUS_ACTIVE,
            ]);

            $group->students()->attach($student->id, [
                'grade' => 0,
                'membership_status' => 'active',
            ]);
        }

        StudentNote::query()->create([
            'student_id' => $student->id,
            'body' => 'Особисто для teacherOne',
            'type' => 'task',
            'is_active' => true,
            'audience_roles' => [],
            'audience_user_ids' => [$teacherOne->id],
            'created_by' => $admin->id,
        ]);

        Sanctum::actingAs($teacherOne);

        $this->getJson("/api/students/{$student->id}/notes")
            ->assertOk()
            ->assertJsonPath('data.task.0.body', 'Особисто для teacherOne')
            ->assertJsonPath('meta.active_count', 1);

        Sanctum::actingAs($teacherTwo);

        $this->getJson("/api/students/{$student->id}/notes")
            ->assertOk()
            ->assertJsonPath('data.task', [])
            ->assertJsonPath('meta.active_count', 0);
    }

    public function test_inactive_note_hidden_from_non_creator(): void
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

        StudentNote::query()->create([
            'student_id' => $student->id,
            'body' => 'Неактивна адмінська',
            'type' => 'info',
            'is_active' => false,
            'audience_roles' => [],
            'audience_user_ids' => [],
            'created_by' => $admin->id,
        ]);

        Sanctum::actingAs($teacher);

        $this->getJson("/api/students/{$student->id}/notes")
            ->assertOk()
            ->assertJsonPath('data.info', [])
            ->assertJsonPath('meta.active_count', 0);

        Sanctum::actingAs($admin);

        $this->getJson("/api/students/{$student->id}/notes")
            ->assertOk()
            ->assertJsonPath('data.info.0.body', 'Неактивна адмінська')
            ->assertJsonPath('meta.active_count', 0);
    }

    public function test_search_recipients_filters_by_query_and_roles(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $teacher->update(['name' => 'Олена Викладач', 'email' => 'olena@school.test']);
        $manager = $this->createUserWithRole('manager');
        $manager->update(['name' => 'Марія Менеджер', 'email' => 'maria@school.test']);

        Sanctum::actingAs($admin);

        $this->getJson('/api/student-note-recipients/search?q=Олена&roles[]=teacher')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $teacher->id);

        $this->getJson('/api/student-note-recipients/search?q=Марія&roles[]=manager')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $manager->id);
    }

    public function test_teacher_group_students_include_active_notes_count(): void
    {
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

        StudentNote::query()->create([
            'student_id' => $student->id,
            'body' => 'Активна',
            'type' => 'info',
            'is_active' => true,
            'audience_roles' => ['teacher'],
            'audience_user_ids' => [],
            'created_by' => $teacher->id,
        ]);

        StudentNote::query()->create([
            'student_id' => $student->id,
            'body' => 'Неактивна',
            'type' => 'alert',
            'is_active' => false,
            'audience_roles' => ['teacher'],
            'audience_user_ids' => [],
            'created_by' => $teacher->id,
        ]);

        Sanctum::actingAs($teacher);

        $this->getJson('/api/teacher/groups')
            ->assertOk()
            ->assertJsonPath('data.0.students.0.active_notes_count', 1);
    }

    public function test_teacher_receives_notification_when_admin_creates_student_note_for_teachers(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $otherTeacher = $this->createUserWithRole('teacher');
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
            'body' => 'Перевірити домашнє завдання',
            'type' => 'task',
            'audience_roles' => ['teacher'],
        ])->assertCreated();

        $this->assertDatabaseHas('student_note_notifications', [
            'user_id' => $teacher->id,
        ]);

        $this->assertDatabaseMissing('student_note_notifications', [
            'user_id' => $otherTeacher->id,
        ]);

        Sanctum::actingAs($teacher);

        $this->getJson('/api/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.count', 1);

        $this->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.type', 'student_note')
            ->assertJsonPath('data.0.title', 'Перевірити домашнє завдання');
    }

    private function createUserWithRole(string $role): User
    {
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'manager', 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->assignRole($role);

        return $user;
    }
}
