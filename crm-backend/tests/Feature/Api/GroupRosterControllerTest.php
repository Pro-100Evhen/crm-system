<?php

namespace Tests\Feature\Api;

use App\Models\Group;
use App\Models\GroupEnrollmentHistory;
use App\Models\User;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class GroupRosterControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_view_group_management_payload(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $students = StudentFactory::new()->count(2)->create(['tuition_fee' => 4000]);

        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => Group::STATUS_ACTIVE,
        ]);

        foreach ($students as $student) {
            $group->students()->attach($student->id, [
                'grade' => 0,
                'membership_status' => 'active',
            ]);
        }

        Sanctum::actingAs($admin);

        $response = $this->getJson("/api/admin/groups/{$group->id}/management");

        $response->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.summary.active_students', 2)
            ->assertJsonCount(2, 'data.students');
    }

    public function test_admin_can_transfer_student_and_persist_history(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $student = StudentFactory::new()->create();

        $fromGroup = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => Group::STATUS_ACTIVE,
        ]);
        $toGroup = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $fromGroup->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
            'monthly_fee' => 5000,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/groups/{$fromGroup->id}/students/{$student->id}/transfer", [
            'to_group_id' => $toGroup->id,
        ])->assertOk();

        $this->assertDatabaseHas('group_student', [
            'group_id' => $fromGroup->id,
            'student_id' => $student->id,
            'membership_status' => 'archived',
        ]);

        $this->assertDatabaseHas('group_student', [
            'group_id' => $toGroup->id,
            'student_id' => $student->id,
            'membership_status' => 'active',
        ]);

        $this->assertDatabaseHas('group_enrollment_history', [
            'student_id' => $student->id,
            'from_group_id' => $fromGroup->id,
            'to_group_id' => $toGroup->id,
            'action' => GroupEnrollmentHistory::ACTION_TRANSFER,
            'performed_by' => $admin->id,
        ]);
    }

    public function test_admin_can_bulk_update_monthly_fee_with_audit_history(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $students = StudentFactory::new()->count(2)->create();

        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => Group::STATUS_ACTIVE,
        ]);

        foreach ($students as $student) {
            $group->students()->attach($student->id, [
                'grade' => 0,
                'membership_status' => 'active',
                'monthly_fee' => 3000,
            ]);
        }

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/groups/{$group->id}/students/bulk", [
            'action' => 'update_monthly_fee',
            'student_ids' => $students->pluck('id')->all(),
            'monthly_fee' => 4500,
        ])->assertOk();

        foreach ($students as $student) {
            $this->assertDatabaseHas('group_student', [
                'group_id' => $group->id,
                'student_id' => $student->id,
                'monthly_fee' => 4500,
            ]);
        }

        $this->assertDatabaseHas('group_enrollment_history', [
            'student_id' => $students[0]->id,
            'action' => GroupEnrollmentHistory::ACTION_TUITION_UPDATE,
            'monthly_fee_before' => 3000,
            'monthly_fee_after' => 4500,
        ]);
    }

    public function test_admin_bulk_rejects_non_student_ids(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => Group::STATUS_ACTIVE,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/groups/{$group->id}/students/bulk", [
            'action' => 'update_monthly_fee',
            'student_ids' => [$teacher->id],
            'monthly_fee' => 4500,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['student_ids.0']);
    }

    public function test_admin_waitlist_rejects_non_student_id(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => Group::STATUS_ACTIVE,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson("/api/admin/groups/{$group->id}/waitlist", [
            'student_id' => $teacher->id,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['student_id']);
    }

    public function test_student_profile_includes_additional_info(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $student = StudentFactory::new()->create([
            'additional_info' => 'Переведений з групи A1',
        ]);

        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $group->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);

        Sanctum::actingAs($admin);

        $this->getJson("/api/admin/groups/{$group->id}/students/{$student->id}/profile")
            ->assertOk()
            ->assertJsonPath('data.student.additional_info', 'Переведений з групи A1')
            ->assertJsonCount(1, 'data.group_history')
            ->assertJsonPath('data.group_history.0.is_current', true);
    }

    public function test_student_profile_lists_past_and_current_groups(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $student = StudentFactory::new()->create();

        $pastGroup = Group::factory()->create([
            'name' => 'Spanish A1',
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => Group::STATUS_ACTIVE,
        ]);
        $currentGroup = Group::factory()->create([
            'name' => 'Spanish B1',
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $pastGroup->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'archived',
            'left_at' => now()->subMonth(),
        ]);
        $currentGroup->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);

        Sanctum::actingAs($admin);

        $this->getJson("/api/admin/groups/{$currentGroup->id}/students/{$student->id}/profile")
            ->assertOk()
            ->assertJsonCount(2, 'data.group_history')
            ->assertJsonPath('data.group_history.0.name', 'Spanish B1')
            ->assertJsonPath('data.group_history.0.is_current', true)
            ->assertJsonPath('data.group_history.1.name', 'Spanish A1')
            ->assertJsonPath('data.group_history.1.is_current', false);
    }

    public function test_manager_can_view_group_management_payload(): void
    {
        $manager = $this->createUserWithRole('manager');
        $teacher = $this->createUserWithRole('teacher');
        $student = StudentFactory::new()->create(['tuition_fee' => 4000]);

        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $group->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
            'monthly_fee' => 3500,
        ]);

        Sanctum::actingAs($manager);

        $this->getJson("/api/admin/groups/{$group->id}/management")
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonMissingPath('data.students.0.monthly_fee')
            ->assertJsonMissingPath('data.students.0.payment_status')
            ->assertJsonMissingPath('data.students.0.balance');
    }

    public function test_admin_sees_manager_prefix_in_student_display_name(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');
        $manager = $this->createUserWithRole('manager');
        $manager->update(['name' => 'Іван Петренко']);

        $student = StudentFactory::new()->create([
            'name' => 'Шевченко Тарас Григорович',
            'referral_manager_id' => $manager->id,
            'parent_contacts' => [
                [
                    'full_name' => 'Петренко Іван',
                    'phone' => '+380671112233',
                    'relationship' => 'батько',
                ],
            ],
        ]);

        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $group->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
        ]);

        Sanctum::actingAs($admin);

        $this->getJson("/api/admin/groups/{$group->id}/students/{$student->id}/profile")
            ->assertOk()
            ->assertJsonPath('data.student.admin_display_name', '[ІП] Шевченко Тарас Григорович')
            ->assertJsonPath('data.student.referral_manager.abbreviation', 'ІП')
            ->assertJsonCount(1, 'data.student.parent_contacts');
    }

    public function test_manager_cannot_update_monthly_fee(): void
    {
        $manager = $this->createUserWithRole('manager');
        $teacher = $this->createUserWithRole('teacher');
        $student = StudentFactory::new()->create();

        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $group->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
            'monthly_fee' => 3000,
        ]);

        Sanctum::actingAs($manager);

        $this->patchJson("/api/admin/groups/{$group->id}/students/{$student->id}", [
            'monthly_fee' => 4500,
            'name' => 'Updated Name',
        ])->assertOk();

        $this->assertDatabaseHas('users', [
            'id' => $student->id,
            'name' => 'Updated Name',
        ]);
        $this->assertDatabaseHas('group_student', [
            'group_id' => $group->id,
            'student_id' => $student->id,
            'monthly_fee' => 3000,
        ]);
    }

    public function test_manager_cannot_access_profit_analytics(): void
    {
        $manager = $this->createUserWithRole('manager');

        Sanctum::actingAs($manager);

        $this->getJson('/api/admin/analytics/profit')->assertForbidden();
    }

    public function test_manager_cannot_bulk_update_monthly_fee(): void
    {
        $manager = $this->createUserWithRole('manager');
        $teacher = $this->createUserWithRole('teacher');
        $student = StudentFactory::new()->create();

        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $group->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
            'monthly_fee' => 3000,
        ]);

        Sanctum::actingAs($manager);

        $this->postJson("/api/admin/groups/{$group->id}/students/bulk", [
            'action' => 'update_monthly_fee',
            'student_ids' => [$student->id],
            'monthly_fee' => 4500,
        ])->assertForbidden();
    }

    public function test_manager_student_profile_hides_finance_fields(): void
    {
        $manager = $this->createUserWithRole('manager');
        $teacher = $this->createUserWithRole('teacher');
        $student = StudentFactory::new()->create(['tuition_fee' => 4000]);

        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 5,
            'status' => Group::STATUS_ACTIVE,
        ]);

        $group->students()->attach($student->id, [
            'grade' => 0,
            'membership_status' => 'active',
            'monthly_fee' => 3500,
        ]);

        Sanctum::actingAs($manager);

        $this->getJson("/api/admin/groups/{$group->id}/students/{$student->id}/profile")
            ->assertOk()
            ->assertJsonMissingPath('data.student.monthly_fee')
            ->assertJsonMissingPath('data.metrics.monthly_fee')
            ->assertJsonMissingPath('data.metrics.balance')
            ->assertJsonMissingPath('data.metrics.payment_status')
            ->assertJsonPath('data.payment_history', []);
    }

    private function createUserWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->assignRole($role);

        return $user;
    }
}
