<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class TeacherJournalListTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-06-15 12:00:00');
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_teacher_can_list_past_lessons_with_offset_pagination(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::query()->create(['name' => 'Eng', 'code' => 'EN-1']);

        foreach (range(1, 5) as $day) {
            Lesson::query()->create([
                'group_id' => $group->id,
                'course_id' => $course->id,
                'teacher_id' => $teacher->id,
                'start_time' => Carbon::parse("2026-06-{$day} 10:00:00"),
                'end_time' => Carbon::parse("2026-06-{$day} 11:00:00"),
                'status' => Lesson::STATUS_COMPLETED,
                'is_closed' => false,
            ]);
        }

        Sanctum::actingAs($teacher);

        $this->getJson('/api/lessons?sort=desc&only_past=1&per_page=3&offset=0')
            ->assertOk()
            ->assertJsonPath('data.pagination.offset', 0)
            ->assertJsonPath('data.pagination.per_page', 3)
            ->assertJsonPath('data.pagination.total', 5)
            ->assertJsonPath('data.pagination.has_more_older', true)
            ->assertJsonPath('data.pagination.has_more_newer', false)
            ->assertJsonCount(3, 'data.lessons');

        $this->getJson('/api/lessons?sort=desc&only_past=1&per_page=3&offset=3')
            ->assertOk()
            ->assertJsonPath('data.pagination.has_more_older', false)
            ->assertJsonPath('data.pagination.has_more_newer', true)
            ->assertJsonCount(2, 'data.lessons');
    }

    public function test_attendance_grade_must_be_integer_up_to_twelve(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::query()->create(['name' => 'Eng', 'code' => 'EN-2']);
        $student = \Database\Factories\StudentFactory::new()->create();
        $group->students()->attach($student->id);

        $lesson = Lesson::query()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-10 10:00:00',
            'end_time' => '2026-06-10 11:00:00',
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => false,
        ]);

        Sanctum::actingAs($teacher);

        $this->postJson("/api/teacher/lessons/{$lesson->id}/attendance", [
            'records' => [
                [
                    'student_id' => $student->id,
                    'status' => 'present',
                    'grade' => 8.5,
                ],
            ],
        ])->assertUnprocessable();

        $this->postJson("/api/teacher/lessons/{$lesson->id}/attendance", [
            'records' => [
                [
                    'student_id' => $student->id,
                    'status' => 'present',
                    'grade' => 11,
                ],
            ],
        ])
            ->assertOk()
            ->assertJsonPath('data.records.0.grade', 11);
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
