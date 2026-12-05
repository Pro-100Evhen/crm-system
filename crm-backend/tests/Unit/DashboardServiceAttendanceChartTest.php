<?php

namespace Tests\Unit;

use App\Models\AttendanceRecord;
use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use App\Services\DashboardService;
use Carbon\Carbon;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardServiceAttendanceChartTest extends TestCase
{
    use RefreshDatabase;

    public function test_chart_attendance_uses_journal_not_legacy_table(): void
    {
        Carbon::setLocale('uk');
        Carbon::setTestNow('2026-05-15 12:00:00');

        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::create(['name' => 'Eng', 'code' => 'ENG-TEST']);
        $student = StudentFactory::new()->create();

        $lesson = Lesson::create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => Carbon::parse('2026-05-10 10:00:00'),
            'end_time' => Carbon::parse('2026-05-10 11:30:00'),
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => false,
        ]);

        AttendanceRecord::create([
            'lesson_id' => $lesson->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_PRESENT,
        ]);

        $chartData = app(DashboardService::class)->getStats()['chartData'];
        $may = collect($chartData)->firstWhere('month', '2026-05');

        $this->assertNotNull($may);
        $this->assertSame(100, $may['attendance']);

        Carbon::setTestNow();
    }
}
