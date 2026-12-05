<?php

namespace Tests\Unit;

use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use App\Services\TeacherWorkloadAnalyticsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class TeacherWorkloadAnalyticsServiceTest extends TestCase
{
    use RefreshDatabase;

    private TeacherWorkloadAnalyticsService $service;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-06-15 12:00:00');
        $this->service = app(TeacherWorkloadAnalyticsService::class);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_counts_past_and_future_non_cancelled_lessons(): void
    {
        [$group, $course, $teacher] = $this->seedGroupCourseTeacher();

        $this->createLesson($group, $course, $teacher->id, '2026-06-10 10:00:00', Lesson::STATUS_COMPLETED);
        $this->createLesson($group, $course, $teacher->id, '2026-06-20 10:00:00', Lesson::STATUS_SCHEDULED);

        $anchor = Carbon::parse('2026-06-15');
        ['from' => $from, 'to' => $to] = $this->service->resolvePeriodBounds('month', $anchor);

        $this->assertSame(2, $this->service->countForTeacher($teacher->id, $from, $to));
    }

    public function test_cancelled_lessons_are_excluded_from_count(): void
    {
        [$group, $course, $teacher] = $this->seedGroupCourseTeacher();

        $this->createLesson($group, $course, $teacher->id, '2026-06-12 10:00:00', Lesson::STATUS_COMPLETED);
        $this->createLesson($group, $course, $teacher->id, '2026-06-14 10:00:00', Lesson::STATUS_CANCELLED);

        $anchor = Carbon::parse('2026-06-15');
        ['from' => $from, 'to' => $to] = $this->service->resolvePeriodBounds('month', $anchor);

        $this->assertSame(1, $this->service->countForTeacher($teacher->id, $from, $to));
    }

    public function test_effective_teacher_from_group_when_lesson_teacher_null(): void
    {
        [$group, $course, $teacher] = $this->seedGroupCourseTeacher();

        $this->createLesson($group, $course, null, '2026-06-12 10:00:00', Lesson::STATUS_SCHEDULED);

        $anchor = Carbon::parse('2026-06-15');
        ['from' => $from, 'to' => $to] = $this->service->resolvePeriodBounds('month', $anchor);

        $this->assertSame(1, $this->service->countForTeacher($teacher->id, $from, $to));
    }

    public function test_salary_preview_is_zero_when_no_lessons(): void
    {
        [$group, $course, $teacher] = $this->seedGroupCourseTeacher();
        unset($group);

        $result = $this->service->salaryPreview(
            $teacher->id,
            'week',
            500.0,
            Carbon::parse('2026-06-15'),
        );

        $this->assertSame(0, $result['lessons_count']);
        $this->assertSame(0.0, $result['total_salary']);
        $this->assertSame('UAH', $result['currency']);
    }

    public function test_salary_preview_multiplies_count_by_rate(): void
    {
        [$group, $course, $teacher] = $this->seedGroupCourseTeacher();

        foreach (['2026-06-16', '2026-06-17'] as $day) {
            $this->createLesson($group, $course, $teacher->id, $day.' 10:00:00', Lesson::STATUS_SCHEDULED);
        }

        $result = $this->service->salaryPreview(
            $teacher->id,
            'week',
            250.5,
            Carbon::parse('2026-06-17'),
        );

        $this->assertSame(2, $result['lessons_count']);
        $this->assertSame(501.0, $result['total_salary']);
    }

    /**
     * @return array{0: Group, 1: Course, 2: User}
     */
    private function seedGroupCourseTeacher(): array
    {
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => 'active',
        ]);

        $course = Course::query()->create([
            'name' => 'Math',
            'code' => 'M-1',
        ]);

        return [$group, $course, $teacher];
    }

    private function createLesson(
        Group $group,
        Course $course,
        ?int $teacherId,
        string $start,
        string $status,
    ): Lesson {
        $startAt = Carbon::parse($start);

        return Lesson::query()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacherId,
            'start_time' => $startAt,
            'end_time' => $startAt->copy()->addHour(),
            'status' => $status,
            'is_closed' => false,
        ]);
    }
}
