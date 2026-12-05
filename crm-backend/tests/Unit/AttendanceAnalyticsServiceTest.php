<?php

namespace Tests\Unit;

use App\Models\AttendanceRecord;
use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use App\Services\AttendanceAnalysisService;
use App\Services\AttendanceAnalyticsService;
use App\Services\DashboardAttendanceStatsService;
use Carbon\Carbon;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AttendanceAnalyticsServiceTest extends TestCase
{
    use RefreshDatabase;

    private AttendanceAnalyticsService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new AttendanceAnalyticsService(
            new DashboardAttendanceStatsService,
            new AttendanceAnalysisService,
        );
    }

    public function test_rate_matches_dashboard_formula_and_excludes_excused(): void
    {
        Carbon::setTestNow('2026-05-15 12:00:00');

        $lesson = $this->createPastLesson('2026-05-10 10:00:00');
        $students = StudentFactory::new()->count(4)->create();

        $this->record($lesson, $students[0]->id, AttendanceRecord::STATUS_PRESENT);
        $this->record($lesson, $students[1]->id, AttendanceRecord::STATUS_LATE);
        $this->record($lesson, $students[2]->id, AttendanceRecord::STATUS_ABSENT);
        $this->record($lesson, $students[3]->id, AttendanceRecord::STATUS_EXCUSED);

        $data = $this->service->analyze(
            AttendanceAnalyticsService::PERIOD_MONTH,
            Carbon::parse('2026-05-15'),
        );

        $this->assertSame(67, $data['summary']['rate']);
        $this->assertSame(2, $data['summary']['attended']);
        $this->assertSame(3, $data['summary']['total']);
        $this->assertSame(1, $data['summary']['excused']);

        Carbon::setTestNow();
    }

    public function test_rate_is_null_when_no_data(): void
    {
        Carbon::setTestNow('2026-05-15 12:00:00');

        $data = $this->service->analyze(
            AttendanceAnalyticsService::PERIOD_MONTH,
            Carbon::parse('2026-05-15'),
        );

        $this->assertNull($data['summary']['rate']);
        $this->assertSame(0, $data['summary']['total']);

        Carbon::setTestNow();
    }

    public function test_incomplete_journals_counts_lessons_with_missing_records(): void
    {
        Carbon::setTestNow('2026-06-15 12:00:00');

        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::create(['name' => 'Test', 'code' => 'T-'.uniqid()]);
        $students = StudentFactory::new()->count(3)->create();
        foreach ($students as $student) {
            $group->students()->attach($student->id, ['membership_status' => 'active']);
        }

        $lesson = Lesson::create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => Carbon::parse('2026-06-10 10:00:00'),
            'end_time' => Carbon::parse('2026-06-10 11:30:00'),
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => false,
        ]);

        $this->record($lesson, $students[0]->id, AttendanceRecord::STATUS_PRESENT);
        $this->record($lesson, $students[1]->id, AttendanceRecord::STATUS_PRESENT);

        $data = $this->service->analyze(
            AttendanceAnalyticsService::PERIOD_MONTH,
            Carbon::parse('2026-06-15'),
        );

        $this->assertSame(1, $data['summary']['incomplete_journals']);

        Carbon::setTestNow();
    }

    public function test_series_returns_buckets_with_rates(): void
    {
        Carbon::setTestNow('2026-06-05 12:00:00');

        $lesson = $this->createPastLesson('2026-06-02 10:00:00');
        $students = StudentFactory::new()->count(2)->create();
        $this->record($lesson, $students[0]->id, AttendanceRecord::STATUS_PRESENT);
        $this->record($lesson, $students[1]->id, AttendanceRecord::STATUS_ABSENT);

        $data = $this->service->analyze(
            AttendanceAnalyticsService::PERIOD_MONTH,
            Carbon::parse('2026-06-05'),
        );

        $this->assertNotEmpty($data['series']);
        $point = collect($data['series'])->firstWhere('key', '2026-06-02');
        $this->assertNotNull($point);
        $this->assertSame(50, $point['rate']);

        Carbon::setTestNow();
    }

    public function test_group_filter_narrows_breakdown(): void
    {
        Carbon::setTestNow('2026-06-15 12:00:00');

        $lessonA = $this->createPastLesson('2026-06-10 10:00:00');
        $lessonB = $this->createPastLesson('2026-06-11 10:00:00');
        $student = StudentFactory::new()->create();
        $this->record($lessonA, $student->id, AttendanceRecord::STATUS_PRESENT);
        $this->record($lessonB, $student->id, AttendanceRecord::STATUS_ABSENT);

        $data = $this->service->analyze(
            AttendanceAnalyticsService::PERIOD_MONTH,
            Carbon::parse('2026-06-15'),
            null,
            null,
            ['group_id' => $lessonA->group_id],
        );

        $this->assertCount(1, $data['breakdown']['groups']);
        $this->assertSame($lessonA->group_id, $data['breakdown']['groups'][0]['group_id']);
        $this->assertSame(100, $data['breakdown']['groups'][0]['rate']);

        Carbon::setTestNow();
    }

    public function test_alerts_are_filtered_by_group_scope(): void
    {
        Carbon::setTestNow('2026-06-15 12:00:00');

        $teacher = User::factory()->create();
        $groupA = Group::factory()->create(['teacher_id' => $teacher->id]);
        $groupB = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::create(['name' => 'Test', 'code' => 'T-'.uniqid()]);
        $student = StudentFactory::new()->create(['status' => 'active']);
        $groupA->students()->attach($student->id, ['membership_status' => 'active']);
        $groupB->students()->attach($student->id, ['membership_status' => 'active']);

        foreach (['2026-06-10 10:00:00', '2026-06-11 10:00:00'] as $startTime) {
            $lessonA = Lesson::create([
                'group_id' => $groupA->id,
                'course_id' => $course->id,
                'teacher_id' => $teacher->id,
                'start_time' => Carbon::parse($startTime),
                'end_time' => Carbon::parse($startTime)->addMinutes(90),
                'status' => Lesson::STATUS_COMPLETED,
                'is_closed' => false,
            ]);
            $this->record($lessonA, $student->id, AttendanceRecord::STATUS_ABSENT);

            $lessonB = Lesson::create([
                'group_id' => $groupB->id,
                'course_id' => $course->id,
                'teacher_id' => $teacher->id,
                'start_time' => Carbon::parse($startTime),
                'end_time' => Carbon::parse($startTime)->addMinutes(90),
                'status' => Lesson::STATUS_COMPLETED,
                'is_closed' => false,
            ]);
            $this->record($lessonB, $student->id, AttendanceRecord::STATUS_ABSENT);
        }

        $unscoped = $this->service->analyze(
            AttendanceAnalyticsService::PERIOD_MONTH,
            Carbon::parse('2026-06-15'),
        );
        $this->assertCount(2, $unscoped['alerts']['consecutive_absent']);

        $scoped = $this->service->analyze(
            AttendanceAnalyticsService::PERIOD_MONTH,
            Carbon::parse('2026-06-15'),
            null,
            null,
            ['group_id' => $groupA->id],
        );
        $this->assertTrue($scoped['filters']['scope_active']);
        $this->assertCount(1, $scoped['alerts']['consecutive_absent']);
        $this->assertSame($groupA->id, $scoped['alerts']['consecutive_absent'][0]['group_id']);

        Carbon::setTestNow();
    }

    public function test_alerts_are_filtered_by_course_scope_on_lessons_course_id(): void
    {
        Carbon::setTestNow('2026-06-15 12:00:00');

        $teacher = User::factory()->create();
        $groupA = Group::factory()->create(['teacher_id' => $teacher->id]);
        $groupB = Group::factory()->create(['teacher_id' => $teacher->id]);
        $courseA = Course::create(['name' => 'Course A', 'code' => 'A-'.uniqid()]);
        $courseB = Course::create(['name' => 'Course B', 'code' => 'B-'.uniqid()]);
        $student = StudentFactory::new()->create(['status' => 'active']);
        $groupA->students()->attach($student->id, ['membership_status' => 'active']);
        $groupB->students()->attach($student->id, ['membership_status' => 'active']);

        foreach (['2026-06-10 10:00:00', '2026-06-11 10:00:00'] as $startTime) {
            $lessonA = Lesson::create([
                'group_id' => $groupA->id,
                'course_id' => $courseA->id,
                'teacher_id' => $teacher->id,
                'start_time' => Carbon::parse($startTime),
                'end_time' => Carbon::parse($startTime)->addMinutes(90),
                'status' => Lesson::STATUS_COMPLETED,
                'is_closed' => false,
            ]);
            $this->record($lessonA, $student->id, AttendanceRecord::STATUS_ABSENT);

            $lessonB = Lesson::create([
                'group_id' => $groupB->id,
                'course_id' => $courseB->id,
                'teacher_id' => $teacher->id,
                'start_time' => Carbon::parse($startTime),
                'end_time' => Carbon::parse($startTime)->addMinutes(90),
                'status' => Lesson::STATUS_COMPLETED,
                'is_closed' => false,
            ]);
            $this->record($lessonB, $student->id, AttendanceRecord::STATUS_ABSENT);
        }

        $scoped = $this->service->analyze(
            AttendanceAnalyticsService::PERIOD_MONTH,
            Carbon::parse('2026-06-15'),
            null,
            null,
            ['course_id' => $courseA->id],
        );

        $this->assertTrue($scoped['filters']['scope_active']);
        $this->assertCount(1, $scoped['alerts']['consecutive_absent']);
        $this->assertSame($groupA->id, $scoped['alerts']['consecutive_absent'][0]['group_id']);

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
