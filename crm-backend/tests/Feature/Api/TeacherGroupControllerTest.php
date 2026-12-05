<?php

namespace Tests\Feature\Api;

use App\Models\Group;
use App\Models\User;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class TeacherGroupControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_teacher_can_list_own_groups_with_students(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $student = StudentFactory::new()->create();
        $group->students()->attach($student->id, ['grade' => 85]);

        Sanctum::actingAs($teacher);

        $this->getJson('/api/teacher/groups')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $group->id)
            ->assertJsonPath('data.0.students_count', 1);
    }

    public function test_teacher_can_update_student_grade_in_own_group(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $student = StudentFactory::new()->create();
        $group->students()->attach($student->id, ['grade' => 70]);

        Sanctum::actingAs($teacher);

        $this->patchJson("/api/teacher/groups/{$group->id}/students/{$student->id}/grade", [
            'grade' => 95,
        ])
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.grade', 95);

        $this->assertDatabaseHas('group_student', [
            'group_id' => $group->id,
            'student_id' => $student->id,
            'grade' => 95,
        ]);
    }

    public function test_teacher_cannot_update_grade_for_foreign_group(): void
    {
        $teacherA = $this->createUserWithRole('teacher');
        $teacherB = $this->createUserWithRole('teacher');
        $group = Group::factory()->create(['teacher_id' => $teacherB->id]);
        $student = StudentFactory::new()->create();
        $group->students()->attach($student->id);

        Sanctum::actingAs($teacherA);

        $this->patchJson("/api/teacher/groups/{$group->id}/students/{$student->id}/grade", [
            'grade' => 80,
        ])->assertNotFound();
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
