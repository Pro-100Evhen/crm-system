<?php

namespace Tests\Unit;

use App\Models\AttendanceRecord;
use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use App\Services\DashboardAttendanceStatsService;
use Carbon\Carbon;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardAttendanceStatsServiceTest extends TestCase
{
    use RefreshDatabase;

    private DashboardAttendanceStatsService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new DashboardAttendanceStatsService;
    }

    public function test_rate_counts_present_and_late_excludes_excused(): void
    {
        Carbon::setTestNow('2026-05-15 12:00:00');

        $lesson = $this->createPastLesson('2026-05-10 10:00:00');
        $students = StudentFactory::new()->count(4)->create();

        $this->record($lesson, $students[0]->id, AttendanceRecord::STATUS_PRESENT);
        $this->record($lesson, $students[1]->id, AttendanceRecord::STATUS_LATE);
        $this->record($lesson, $students[2]->id, AttendanceRecord::STATUS_ABSENT);
        $this->record($lesson, $students[3]->id, AttendanceRecord::STATUS_EXCUSED);

        $rate = $this->service->rateForPeriod(
            Carbon::parse('2026-05-01'),
            Carbon::parse('2026-05-31'),
        );

        $this->assertSame(67, $rate);

        Carbon::setTestNow();
    }

    public function test_rate_is_null_when_no_marked_records(): void
    {
        Carbon::setTestNow('2026-05-15 12:00:00');

        $rate = $this->service->rateForPeriod(
            Carbon::parse('2026-05-01'),
            Carbon::parse('2026-05-31'),
        );

        $this->assertNull($rate);

        Carbon::setTestNow();
    }

    public function test_cancelled_lesson_is_excluded(): void
    {
        Carbon::setTestNow('2026-05-15 12:00:00');

        $lesson = $this->createPastLesson('2026-05-10 10:00:00', Lesson::STATUS_CANCELLED);
        $student = StudentFactory::new()->create();
        $this->record($lesson, $student->id, AttendanceRecord::STATUS_PRESENT);

        $rate = $this->service->rateForPeriod(
            Carbon::parse('2026-05-01'),
            Carbon::parse('2026-05-31'),
        );

        $this->assertNull($rate);

        Carbon::setTestNow();
    }

    public function test_future_lesson_in_month_is_excluded(): void
    {
        Carbon::setTestNow('2026-05-15 12:00:00');

        $lesson = $this->createPastLesson('2026-05-20 10:00:00');
        $student = StudentFactory::new()->create();
        $this->record($lesson, $student->id, AttendanceRecord::STATUS_PRESENT);

        $rate = $this->service->rateForPeriod(
            Carbon::parse('2026-05-01'),
            Carbon::parse('2026-05-31'),
        );

        $this->assertNull($rate);

        Carbon::setTestNow();
    }

    private function createPastLesson(string $startTime, string $status = Lesson::STATUS_COMPLETED): Lesson
    {
        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::create([
            'name' => 'Test Course',
            'code' => 'TEST-'.uniqid(),
        ]);

        return Lesson::create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => Carbon::parse($startTime),
            'end_time' => Carbon::parse($startTime)->addMinutes(90),
            'status' => $status,
            'is_closed' => false,
        ]);
    }

    private function record(Lesson $lesson, int $studentId, string $status): void
    {
        AttendanceRecord::create([
            'lesson_id' => $lesson->id,
            'student_id' => $studentId,
            'status' => $status,
        ]);
    }
}
