<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class TeacherLessonLinkApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_teacher_can_update_group_default_lesson_url(): void
    {
        $teacher = $this->createTeacher();
        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);

        Sanctum::actingAs($teacher);

        $this->patchJson("/api/teacher/groups/{$group->id}", [
            'default_lesson_url' => 'https://zoom.us/j/group-room',
        ])
            ->assertOk()
            ->assertJsonPath('data.default_lesson_url', 'https://zoom.us/j/group-room');
    }

    public function test_teacher_can_clear_group_default_lesson_url(): void
    {
        $teacher = $this->createTeacher();
        $group = Group::factory()->active()->create([
            'teacher_id' => $teacher->id,
            'default_lesson_url' => 'https://zoom.us/j/old',
        ]);

        Sanctum::actingAs($teacher);

        $this->patchJson("/api/teacher/groups/{$group->id}", [
            'default_lesson_url' => '',
        ])
            ->assertOk()
            ->assertJsonPath('data.default_lesson_url', null);
    }

    public function test_teacher_cannot_update_other_teacher_group_link(): void
    {
        $teacher = $this->createTeacher();
        $other = $this->createTeacher();
        $group = Group::factory()->active()->create(['teacher_id' => $other->id]);

        Sanctum::actingAs($teacher);

        $this->patchJson("/api/teacher/groups/{$group->id}", [
            'default_lesson_url' => 'https://zoom.us/j/hack',
        ])->assertNotFound();
    }

    public function test_teacher_can_update_lesson_meeting_url(): void
    {
        $teacher = $this->createTeacher();
        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $course = Course::query()->create(['name' => 'English', 'code' => 'EN']);
        $lesson = Lesson::factory()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
        ]);

        Sanctum::actingAs($teacher);

        $this->patchJson("/api/teacher/lessons/{$lesson->id}/meeting-link", [
            'meeting_url' => 'https://meet.google.com/lesson',
        ])
            ->assertOk()
            ->assertJsonPath('data.meeting_url', 'https://meet.google.com/lesson');
    }

    public function test_teacher_cannot_update_lesson_link_for_foreign_group(): void
    {
        $teacher = $this->createTeacher();
        $other = $this->createTeacher();
        $group = Group::factory()->active()->create(['teacher_id' => $other->id]);
        $course = Course::query()->create(['name' => 'English', 'code' => 'EN']);
        $lesson = Lesson::factory()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $other->id,
        ]);

        Sanctum::actingAs($teacher);

        $this->patchJson("/api/teacher/lessons/{$lesson->id}/meeting-link", [
            'meeting_url' => 'https://meet.google.com/lesson',
        ])->assertForbidden();
    }

    private function createTeacher(): User
    {
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        return $teacher;
    }
}
