<?php

namespace Tests\Unit;

use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use App\Services\ProfitAnalyticsService;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ProfitAnalyticsServiceTest extends TestCase
{
    use RefreshDatabase;

    private ProfitAnalyticsService $service;

    protected function setUp(): void
    {
        parent::setUp();
        config(['profit.revenue_mode' => 'simulated']);
        config(['profit.lessons_per_month' => 8]);
        config(['profit.default_teacher_rate_per_lesson' => 500]);
        Carbon::setTestNow('2026-06-15 12:00:00');
        $this->service = app(ProfitAnalyticsService::class);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_analyze_returns_simulated_revenue_expenses_and_groups(): void
    {
        [$group, $course, $teacher] = $this->seedGroupCourseTeacher();
        $student = StudentFactory::new()->create(['tuition_fee' => 8000]);
        $group->students()->attach($student->id);

        $this->createCompletedLesson($group, $course, $teacher->id, '2026-06-10 10:00:00');

        $result = $this->service->analyze('month', Carbon::parse('2026-06-15'));

        $this->assertSame('simulated', $result['mode']);
        $this->assertSame(1000, $result['summary']['revenue']);
        $this->assertSame(500, $result['summary']['expenses']);
        $this->assertSame(500, $result['summary']['profit']);
        $this->assertCount(1, $result['breakdown']['groups']);
        $this->assertSame($group->id, $result['breakdown']['groups'][0]['group_id']);
    }

    public function test_custom_period_uses_explicit_bounds(): void
    {
        [$group, $course, $teacher] = $this->seedGroupCourseTeacher();
        $student = StudentFactory::new()->create(['tuition_fee' => 8000]);
        $group->students()->attach($student->id);

        $this->createCompletedLesson($group, $course, $teacher->id, '2026-06-10 10:00:00');
        $this->createCompletedLesson($group, $course, $teacher->id, '2026-06-18 10:00:00');

        $result = $this->service->analyze(
            'custom',
            null,
            Carbon::parse('2026-06-01'),
            Carbon::parse('2026-06-15'),
        );

        $this->assertSame(1000, $result['summary']['revenue']);
        $this->assertSame('custom', $result['period']);
    }

    public function test_resolve_period_bounds_for_quarter_and_year(): void
    {
        $anchor = Carbon::parse('2026-06-15');

        ['from' => $quarterFrom, 'to' => $quarterTo] = $this->service->resolvePeriodBounds('quarter', $anchor);
        $this->assertSame('2026-04-01 00:00:00', $quarterFrom->toDateTimeString());
        $this->assertSame('2026-06-30 23:59:59', $quarterTo->toDateTimeString());

        ['from' => $yearFrom, 'to' => $yearTo] = $this->service->resolvePeriodBounds('year', $anchor);
        $this->assertSame('2026-01-01 00:00:00', $yearFrom->toDateTimeString());
        $this->assertSame('2026-12-31 23:59:59', $yearTo->toDateTimeString());
    }

    public function test_series_contains_revenue_and_expenses_buckets(): void
    {
        [$group, $course, $teacher] = $this->seedGroupCourseTeacher();
        $student = StudentFactory::new()->create(['tuition_fee' => 8000]);
        $group->students()->attach($student->id);

        $this->createCompletedLesson($group, $course, $teacher->id, '2026-06-01 10:00:00');
        $this->createCompletedLesson($group, $course, $teacher->id, '2026-06-02 10:00:00');

        $result = $this->service->analyze('month', Carbon::parse('2026-06-15'));

        $this->assertNotEmpty($result['series']);
        $totalRevenue = array_sum(array_column($result['series'], 'revenue'));
        $totalExpenses = array_sum(array_column($result['series'], 'expenses'));
        $this->assertSame(2000, $totalRevenue);
        $this->assertSame(1000, $totalExpenses);
    }

    /**
     * @return array{0: Group, 1: Course, 2: User}
     */
    private function seedGroupCourseTeacher(): array
    {
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $group = Group::factory()->active()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 10,
        ]);

        $course = Course::factory()->create();

        return [$group, $course, $teacher];
    }

    private function createCompletedLesson(
        Group $group,
        Course $course,
        int $teacherId,
        string $start,
    ): Lesson {
        $startTime = Carbon::parse($start);
        $endTime = $startTime->copy()->addHour();

        return Lesson::factory()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacherId,
            'start_time' => $startTime,
            'end_time' => $endTime,
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => false,
        ]);
    }
}
