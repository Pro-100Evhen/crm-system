<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\Group;
use App\Models\GroupCourse;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminCourseCrudTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_list_search_and_sort_courses(): void
    {
        $admin = $this->createUserWithRole('admin');

        Course::factory()->create(['name' => 'Zebra Course', 'category' => 'Мови', 'level' => 'B2']);
        Course::factory()->create(['name' => 'Alpha Course', 'category' => 'Мови', 'level' => 'A1']);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/courses?sort=name&direction=asc')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Alpha Course')
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/admin/courses?search=Zebra')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Zebra Course');
    }

    public function test_admin_can_assign_teacher_to_course(): void
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        Sanctum::actingAs($admin);

        $create = $this->postJson('/api/admin/courses', [
            'name' => 'English B2',
            'category' => 'Мови',
            'level' => 'B2',
            'teacher_id' => $teacher->id,
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.teacher_id', $teacher->id)
            ->assertJsonPath('data.teacher.name', $teacher->name);

        $courseId = $create->json('data.id');

        $this->patchJson("/api/admin/courses/{$courseId}", [
            'teacher_id' => null,
        ])
            ->assertOk()
            ->assertJsonPath('data.teacher_id', null);

        $this->assertDatabaseHas('courses', [
            'id' => $courseId,
            'teacher_id' => null,
        ]);
    }

    public function test_admin_cannot_assign_non_teacher_to_course(): void
    {
        $admin = $this->createUserWithRole('admin');
        $student = User::factory()->create();
        $student->syncRoles(['student']);

        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/courses', [
            'name' => 'English B2',
            'category' => 'Мови',
            'level' => 'B2',
            'teacher_id' => $student->id,
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['teacher_id']);
    }

    public function test_admin_can_create_course_with_groups_and_show_group_courses(): void
    {
        $admin = $this->createUserWithRole('admin');
        $groupA = Group::factory()->create();
        $groupB = Group::factory()->create();

        Sanctum::actingAs($admin);

        $create = $this->postJson('/api/admin/courses', [
            'name' => 'Spanish B1',
            'category' => 'Мови',
            'level' => 'B1',
            'code' => 'SPA-B1',
            'description' => 'Середній рівень',
            'group_ids' => [$groupA->id, $groupB->id],
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.name', 'Spanish B1');

        $courseId = $create->json('data.id');

        $this->getJson("/api/admin/courses/{$courseId}")
            ->assertOk()
            ->assertJsonPath('data.groups_count', 2)
            ->assertJsonPath('data.can_delete', true)
            ->assertJsonCount(2, 'data.group_courses');
    }

    public function test_admin_can_update_and_delete_course_template(): void
    {
        $admin = $this->createUserWithRole('admin');
        $course = Course::factory()->create();
        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/courses/{$course->id}", [
            'name' => 'Spanish B1 Updated',
            'level' => 'B2',
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Spanish B1 Updated');

        $this->deleteJson("/api/admin/courses/{$course->id}")
            ->assertOk();

        $this->assertDatabaseMissing('courses', ['id' => $course->id]);
    }

    public function test_admin_can_remove_group_binding_without_lessons(): void
    {
        $admin = $this->createUserWithRole('admin');
        $course = Course::factory()->create();
        $groupA = Group::factory()->create();
        $groupB = Group::factory()->create();
        GroupCourse::factory()->create(['course_id' => $course->id, 'group_id' => $groupA->id]);
        GroupCourse::factory()->create(['course_id' => $course->id, 'group_id' => $groupB->id]);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/courses/{$course->id}", [
            'name' => $course->name,
            'category' => $course->category,
            'level' => $course->level,
            'group_ids' => [$groupA->id],
        ])
            ->assertOk()
            ->assertJsonPath('data.groups_count', 1);

        $this->assertDatabaseHas('group_courses', [
            'course_id' => $course->id,
            'group_id' => $groupA->id,
        ]);
        $this->assertDatabaseMissing('group_courses', [
            'course_id' => $course->id,
            'group_id' => $groupB->id,
        ]);
    }

    public function test_admin_cannot_remove_group_binding_with_lessons(): void
    {
        $admin = $this->createUserWithRole('admin');
        $course = Course::factory()->create();
        $groupA = Group::factory()->create();
        $groupB = Group::factory()->create();
        $bindingB = GroupCourse::factory()->create(['course_id' => $course->id, 'group_id' => $groupB->id]);
        GroupCourse::factory()->create(['course_id' => $course->id, 'group_id' => $groupA->id]);
        Lesson::factory()->create([
            'group_course_id' => $bindingB->id,
            'group_id' => $groupB->id,
            'course_id' => $course->id,
        ]);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/courses/{$course->id}", [
            'name' => $course->name,
            'category' => $course->category,
            'level' => $course->level,
            'group_ids' => [$groupA->id],
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['group_ids']);
    }

    public function test_admin_cannot_delete_course_with_lessons(): void
    {
        $admin = $this->createUserWithRole('admin');
        $groupCourse = GroupCourse::factory()->create();
        Lesson::factory()->create([
            'group_course_id' => $groupCourse->id,
            'group_id' => $groupCourse->group_id,
            'course_id' => $groupCourse->course_id,
        ]);

        Sanctum::actingAs($admin);

        $this->deleteJson("/api/admin/courses/{$groupCourse->course_id}")
            ->assertStatus(422)
            ->assertJsonValidationErrors(['course']);
    }

    public function test_admin_can_delete_course_with_groups_but_no_lessons(): void
    {
        $admin = $this->createUserWithRole('admin');
        $course = Course::factory()->create();
        $groupA = Group::factory()->create();
        $groupB = Group::factory()->create();
        GroupCourse::factory()->create(['course_id' => $course->id, 'group_id' => $groupA->id]);
        GroupCourse::factory()->create(['course_id' => $course->id, 'group_id' => $groupB->id]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/courses')
            ->assertOk()
            ->assertJsonPath('data.0.can_delete', true);

        $this->deleteJson("/api/admin/courses/{$course->id}")
            ->assertOk();

        $this->assertDatabaseMissing('courses', ['id' => $course->id]);
    }

    public function test_admin_can_delete_course_when_active_binding_has_only_cancelled_lessons(): void
    {
        $admin = $this->createUserWithRole('admin');
        $course = Course::factory()->create();
        $group = Group::factory()->create();
        $binding = GroupCourse::factory()->create([
            'course_id' => $course->id,
            'group_id' => $group->id,
        ]);
        Lesson::factory()->create([
            'group_course_id' => $binding->id,
            'group_id' => $group->id,
            'course_id' => $course->id,
            'status' => Lesson::STATUS_CANCELLED,
        ]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/courses')
            ->assertOk()
            ->assertJsonPath('data.0.can_delete', true);

        $this->deleteJson("/api/admin/courses/{$course->id}")
            ->assertOk();
    }

    public function test_admin_can_delete_course_when_only_archived_binding_has_lessons(): void
    {
        $admin = $this->createUserWithRole('admin');
        $course = Course::factory()->create();
        $group = Group::factory()->create();
        $archivedBinding = GroupCourse::factory()->archived()->create([
            'course_id' => $course->id,
            'group_id' => $group->id,
        ]);
        Lesson::factory()->create([
            'group_course_id' => $archivedBinding->id,
            'group_id' => $group->id,
            'course_id' => $course->id,
        ]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/courses')
            ->assertOk()
            ->assertJsonPath('data.0.can_delete', true);

        $this->deleteJson("/api/admin/courses/{$course->id}")
            ->assertOk();

        $this->assertDatabaseMissing('courses', ['id' => $course->id]);
    }

    public function test_statistics_reflect_group_courses(): void
    {
        $admin = $this->createUserWithRole('admin');
        $course = Course::factory()->create();
        $groupA = Group::factory()->create();
        $groupB = Group::factory()->create();
        GroupCourse::factory()->create(['course_id' => $course->id, 'group_id' => $groupA->id]);
        GroupCourse::factory()->archived()->create(['course_id' => $course->id, 'group_id' => $groupB->id]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/courses/statistics')
            ->assertOk()
            ->assertJsonPath('data.templates_total', 1)
            ->assertJsonPath('data.group_courses_active', 1)
            ->assertJsonPath('data.group_courses_archived', 1)
            ->assertJsonPath('data.with_groups', 1);
    }

    public function test_schedule_courses_endpoint_lists_templates(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        Course::factory()->create(['name' => 'Active course']);
        Course::factory()->create(['name' => 'Another course']);

        Sanctum::actingAs($teacher);

        $response = $this->getJson('/api/courses')->assertOk();
        $names = collect($response->json('data'))->pluck('name')->all();

        $this->assertContains('Active course', $names);
        $this->assertContains('Another course', $names);
    }

    public function test_teacher_cannot_manage_admin_courses(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        Sanctum::actingAs($teacher);

        $this->getJson('/api/admin/courses')->assertForbidden();
        $this->postJson('/api/admin/courses', [
            'name' => 'Test',
            'category' => 'Мови',
            'level' => 'A1',
        ])->assertForbidden();
    }

    public function test_create_requires_name_category_and_level(): void
    {
        $admin = $this->createUserWithRole('admin');
        Sanctum::actingAs($admin);

        $this->postJson('/api/admin/courses', [
            'name' => '',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'category', 'level']);
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'student', 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->assignRole($roleName);

        return $user;
    }
}
