<?php

namespace Tests\Unit;

use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use App\Services\DashboardService;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class DashboardServiceFinanceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['profit.revenue_mode' => 'simulated']);
        config(['profit.lessons_per_month' => 8]);
        config(['profit.default_teacher_rate_per_lesson' => 500]);
        Carbon::setTestNow('2026-06-15 12:00:00');
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_dashboard_uses_simulated_profit_for_teacher_stats_and_chart(): void
    {
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $group = Group::factory()->active()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 10,
        ]);

        $student = StudentFactory::new()->create(['tuition_fee' => 8000]);
        $group->students()->attach($student->id);
        $course = Course::factory()->create();

        Lesson::factory()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-10 10:00:00',
            'end_time' => '2026-06-10 11:00:00',
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => false,
        ]);

        $stats = app(DashboardService::class)->getStats();

        $this->assertSame('simulated', $stats['teacher_stats']['finance_mode']);
        $this->assertSame(1000, $stats['teacher_stats']['total_income']);
        $this->assertSame(500, $stats['teacher_stats']['total_expenses']);
        $this->assertSame(500, $stats['teacher_stats']['total_profit']);

        $juneChart = collect($stats['chartData'])->firstWhere('month', '2026-06');
        $this->assertNotNull($juneChart);
        $this->assertSame(500, $juneChart['revenue']);
        $this->assertSame(1000, $juneChart['gross_revenue']);
    }
}
