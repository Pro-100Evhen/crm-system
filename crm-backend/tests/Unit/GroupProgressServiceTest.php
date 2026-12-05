<?php

namespace Tests\Unit;

use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use App\Services\GroupProgressService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class GroupProgressServiceTest extends TestCase
{
    use RefreshDatabase;

    private GroupProgressService $service;

    protected function setUp(): void
    {
        parent::setUp();
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
        $this->service = app(GroupProgressService::class);
    }

    public function test_returns_zero_when_group_has_no_lessons(): void
    {
        $group = $this->createGroup();

        $this->assertSame(0, $this->service->calculateForGroupId($group->id));
    }

    public function test_calculates_progress_from_completed_non_cancelled_lessons(): void
    {
        $group = $this->createGroup();
        $course = Course::factory()->create();
        $now = Carbon::parse('2026-06-10 12:00:00');
        Carbon::setTestNow($now);

        $this->createLesson($group, $course, '2026-06-01 10:00:00', '2026-06-01 11:00:00');
        $this->createLesson($group, $course, '2026-06-02 10:00:00', '2026-06-02 11:00:00');
        $this->createLesson($group, $course, '2026-06-03 10:00:00', '2026-06-03 11:00:00');
        $this->createLesson($group, $course, '2026-06-11 10:00:00', '2026-06-11 11:00:00');
        $this->createLesson($group, $course, '2026-06-12 10:00:00', '2026-06-12 11:00:00');

        $this->assertSame(60, $this->service->calculateForGroupId($group->id, $now));

        Carbon::setTestNow();
    }

    public function test_cancelled_lessons_are_excluded_from_progress(): void
    {
        $group = $this->createGroup();
        $course = Course::factory()->create();
        $now = Carbon::parse('2026-06-10 12:00:00');
        Carbon::setTestNow($now);

        $this->createLesson($group, $course, '2026-06-01 10:00:00', '2026-06-01 11:00:00');
        $this->createLesson($group, $course, '2026-06-02 10:00:00', '2026-06-02 11:00:00', cancelled: true);
        $this->createLesson($group, $course, '2026-06-11 10:00:00', '2026-06-11 11:00:00');

        $this->assertSame(50, $this->service->calculateForGroupId($group->id, $now));

        Carbon::setTestNow();
    }

    public function test_pending_group_can_have_non_zero_progress(): void
    {
        $group = $this->createGroup(['status' => 'pending']);
        $course = Course::factory()->create();
        $now = Carbon::parse('2026-06-10 12:00:00');
        Carbon::setTestNow($now);

        $this->createLesson($group, $course, '2026-06-01 10:00:00', '2026-06-01 11:00:00');
        $this->createLesson($group, $course, '2026-06-11 10:00:00', '2026-06-11 11:00:00');

        $this->assertSame(50, $this->service->calculateForGroupId($group->id, $now));

        Carbon::setTestNow();
    }

    public function test_recalculate_and_save_updates_group_column(): void
    {
        $group = $this->createGroup(['progress' => 99]);
        $course = Course::factory()->create();
        $now = Carbon::parse('2026-06-10 12:00:00');
        Carbon::setTestNow($now);

        $this->createLesson($group, $course, '2026-06-01 10:00:00', '2026-06-01 11:00:00');
        $this->createLesson($group, $course, '2026-06-11 10:00:00', '2026-06-11 11:00:00');

        $this->service->recalculateAndSave($group);

        $this->assertSame(50, $group->fresh()->progress);

        Carbon::setTestNow();
    }

    private function createGroup(array $overrides = []): Group
    {
        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        return Group::factory()->create(array_merge([
            'teacher_id' => $teacher->id,
            'status' => 'active',
            'progress' => 0,
        ], $overrides));
    }

    private function createLesson(
        Group $group,
        Course $course,
        string $start,
        string $end,
        bool $cancelled = false,
    ): Lesson {
        return Lesson::query()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $group->teacher_id,
            'start_time' => $start,
            'end_time' => $end,
            'status' => $cancelled ? Lesson::STATUS_CANCELLED : Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ]);
    }
}
