<?php

namespace Tests\Unit;

use App\Models\AttendanceRecord;
use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use App\Services\AttendanceAnalysisService;
use Carbon\Carbon;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AttendanceAnalysisServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_finds_two_consecutive_absences(): void
    {
        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $student = StudentFactory::new()->create(['status' => 'active']);
        $group->students()->attach($student->id);

        $course = Course::create(['name' => 'Test Course', 'code' => 'TC1']);

        $lessonOlder = $this->createLesson($group, $course, $teacher, now()->subDays(2));
        $lessonRecent = $this->createLesson($group, $course, $teacher, now()->subDay());

        AttendanceRecord::create([
            'lesson_id' => $lessonOlder->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_ABSENT,
        ]);
        AttendanceRecord::create([
            'lesson_id' => $lessonRecent->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_ABSENT,
        ]);

        $service = new AttendanceAnalysisService;
        $alerts = $service->findConsecutiveAbsences();

        $this->assertCount(1, $alerts);
        $this->assertSame('consecutive_absent', $alerts[0]['kind']);
        $this->assertSame($student->name, $alerts[0]['student_name']);
        $this->assertSame($group->name, $alerts[0]['group_name']);
    }

    public function test_finds_today_late_arrival(): void
    {
        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $student = StudentFactory::new()->create(['status' => 'active']);
        $group->students()->attach($student->id);
        $course = Course::create(['name' => 'Test Course', 'code' => 'TC2']);

        $lesson = $this->createLesson($group, $course, $teacher, now()->setTime(10, 0));

        AttendanceRecord::create([
            'lesson_id' => $lesson->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_LATE,
        ]);

        $service = new AttendanceAnalysisService;
        $alerts = $service->findTodayLateArrivals(Carbon::today());

        $this->assertCount(1, $alerts);
        $this->assertSame('late_today', $alerts[0]['kind']);
        $this->assertSame($student->id, $alerts[0]['student_id']);
    }

    public function test_deduplication_excludes_late_when_student_has_consecutive_absences(): void
    {
        Carbon::setTestNow('2026-06-15 18:00:00');

        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $student = StudentFactory::new()->create(['status' => 'active']);
        $group->students()->attach($student->id);
        $course = Course::create(['name' => 'Test Course', 'code' => 'TC4']);

        $lessonLate1 = $this->createLesson($group, $course, $teacher, Carbon::parse('2026-06-11 10:00:00'));
        $lessonLate2 = $this->createLesson($group, $course, $teacher, Carbon::parse('2026-06-12 10:00:00'));
        $lessonAbsent1 = $this->createLesson($group, $course, $teacher, Carbon::parse('2026-06-13 10:00:00'));
        $lessonAbsent2 = $this->createLesson($group, $course, $teacher, Carbon::parse('2026-06-14 10:00:00'));

        foreach ([$lessonLate1, $lessonLate2] as $lesson) {
            AttendanceRecord::create([
                'lesson_id' => $lesson->id,
                'student_id' => $student->id,
                'status' => AttendanceRecord::STATUS_LATE,
            ]);
        }

        foreach ([$lessonAbsent1, $lessonAbsent2] as $lesson) {
            AttendanceRecord::create([
                'lesson_id' => $lesson->id,
                'student_id' => $student->id,
                'status' => AttendanceRecord::STATUS_ABSENT,
            ]);
        }

        $service = new AttendanceAnalysisService;
        $alerts = $service->getDeduplicatedAlerts();

        $this->assertCount(1, $alerts['absent']);
        $this->assertCount(0, $alerts['consecutive_late']);
        $this->assertSame($student->id, $alerts['absent'][0]['student_id']);

        Carbon::setTestNow();
    }

    public function test_finds_two_consecutive_late_arrivals(): void
    {
        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $student = StudentFactory::new()->create(['status' => 'active']);
        $group->students()->attach($student->id);
        $course = Course::create(['name' => 'Test Course', 'code' => 'TC5']);

        $lessonOlder = $this->createLesson($group, $course, $teacher, now()->subDays(2));
        $lessonRecent = $this->createLesson($group, $course, $teacher, now()->subDay());

        AttendanceRecord::create([
            'lesson_id' => $lessonOlder->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_LATE,
        ]);
        AttendanceRecord::create([
            'lesson_id' => $lessonRecent->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_LATE,
        ]);

        $service = new AttendanceAnalysisService;
        $alerts = $service->findConsecutiveLateArrivals();

        $this->assertCount(1, $alerts);
        $this->assertSame('consecutive_late', $alerts[0]['kind']);
    }

    public function test_consecutive_absent_uses_last_two_lessons_not_last_two_records(): void
    {
        Carbon::setTestNow('2026-06-15 18:00:00');

        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $student = StudentFactory::new()->create(['status' => 'active']);
        $group->students()->attach($student->id);
        $course = Course::create(['name' => 'Test Course', 'code' => 'TC6']);

        $lessonAbsent1 = $this->createLesson($group, $course, $teacher, Carbon::parse('2026-06-13 10:00:00'));
        $lessonAbsent2 = $this->createLesson($group, $course, $teacher, Carbon::parse('2026-06-14 10:00:00'));
        $lessonLateToday = $this->createLesson($group, $course, $teacher, Carbon::parse('2026-06-15 10:00:00'));

        foreach ([$lessonAbsent1, $lessonAbsent2] as $lesson) {
            AttendanceRecord::create([
                'lesson_id' => $lesson->id,
                'student_id' => $student->id,
                'status' => AttendanceRecord::STATUS_ABSENT,
            ]);
        }

        AttendanceRecord::create([
            'lesson_id' => $lessonLateToday->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_LATE,
        ]);

        $service = new AttendanceAnalysisService;

        // Сьогодні late, але 13–14.06 — два пропуски поспіль → має бути absent alert
        $this->assertCount(1, $service->findConsecutiveAbsences());

        $deduped = $service->getDeduplicatedAlerts();
        $this->assertCount(1, $deduped['absent']);
        $this->assertCount(0, $deduped['late_today']);

        Carbon::setTestNow();
    }

    public function test_consecutive_absent_triggers_when_last_two_lessons_are_absent(): void
    {
        Carbon::setTestNow('2026-06-15 18:00:00');

        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $student = StudentFactory::new()->create(['status' => 'active']);
        $group->students()->attach($student->id);
        $course = Course::create(['name' => 'Test Course', 'code' => 'TC7']);

        $lessonPresent = $this->createLesson($group, $course, $teacher, Carbon::parse('2026-06-13 10:00:00'));
        $lessonAbsent1 = $this->createLesson($group, $course, $teacher, Carbon::parse('2026-06-14 10:00:00'));
        $lessonAbsent2 = $this->createLesson($group, $course, $teacher, Carbon::parse('2026-06-15 10:00:00'));

        AttendanceRecord::create([
            'lesson_id' => $lessonPresent->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_PRESENT,
        ]);

        foreach ([$lessonAbsent1, $lessonAbsent2] as $lesson) {
            AttendanceRecord::create([
                'lesson_id' => $lesson->id,
                'student_id' => $student->id,
                'status' => AttendanceRecord::STATUS_ABSENT,
            ]);
        }

        $service = new AttendanceAnalysisService;
        $this->assertCount(1, $service->findConsecutiveAbsences());

        Carbon::setTestNow();
    }

    public function test_consecutive_absent_not_triggered_when_only_one_absent_before_late(): void
    {
        Carbon::setTestNow('2026-06-15 18:00:00');

        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $student = StudentFactory::new()->create(['status' => 'active']);
        $group->students()->attach($student->id);
        $course = Course::create(['name' => 'Test Course', 'code' => 'TC8']);

        $lessonAbsent = $this->createLesson($group, $course, $teacher, Carbon::parse('2026-06-14 10:00:00'));
        $lessonLate = $this->createLesson($group, $course, $teacher, Carbon::parse('2026-06-15 10:00:00'));

        AttendanceRecord::create([
            'lesson_id' => $lessonAbsent->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_ABSENT,
        ]);
        AttendanceRecord::create([
            'lesson_id' => $lessonLate->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_LATE,
        ]);

        $service = new AttendanceAnalysisService;
        $this->assertCount(0, $service->findConsecutiveAbsences());

        Carbon::setTestNow();
    }

    public function test_finds_systematic_late_arrivals(): void
    {
        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $student = StudentFactory::new()->create(['status' => 'active']);
        $group->students()->attach($student->id);
        $course = Course::create(['name' => 'Test Course', 'code' => 'TC3']);

        foreach ([5, 4, 3] as $daysAgo) {
            $lesson = $this->createLesson($group, $course, $teacher, now()->subDays($daysAgo));
            AttendanceRecord::create([
                'lesson_id' => $lesson->id,
                'student_id' => $student->id,
                'status' => AttendanceRecord::STATUS_LATE,
            ]);
        }

        $service = new AttendanceAnalysisService(
            systematicLateThreshold: 3,
            systematicLateDays: 30,
        );
        $alerts = $service->findSystematicLateArrivals();

        $this->assertCount(1, $alerts);
        $this->assertSame('systematic_late', $alerts[0]['kind']);
        $this->assertSame(3, $alerts[0]['late_count']);
    }

    private function createLesson(Group $group, Course $course, User $teacher, Carbon $start): Lesson
    {
        return Lesson::create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => $start,
            'end_time' => $start->copy()->addHours(2),
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => true,
        ]);
    }
}
