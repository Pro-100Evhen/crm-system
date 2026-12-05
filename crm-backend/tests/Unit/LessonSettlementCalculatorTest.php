<?php

namespace Tests\Unit;

use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\Payment;
use App\Models\User;
use App\Services\LessonSettlementCalculator;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class LessonSettlementCalculatorTest extends TestCase
{
    use RefreshDatabase;

    private LessonSettlementCalculator $calculator;

    protected function setUp(): void
    {
        parent::setUp();
        config(['profit.revenue_mode' => 'simulated']);
        config(['profit.lessons_per_month' => 8]);
        config(['profit.default_teacher_rate_per_lesson' => 500]);
        Carbon::setTestNow('2026-06-15 12:00:00');
        $this->calculator = app(LessonSettlementCalculator::class);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_totals_from_completed_lessons(): void
    {
        [$group, $course, $teacher, $students] = $this->seedGroupWithStudents(2);

        $this->createCompletedLesson($group, $course, $teacher->id, '2026-06-10 10:00:00');
        $this->createCompletedLesson($group, $course, $teacher->id, '2026-06-12 10:00:00');

        $students[0]->update(['tuition_fee' => 8000]);
        $students[1]->update(['tuition_fee' => 8000]);

        $lessons = $this->calculator->completedLessons(
            Carbon::parse('2026-06-01'),
            Carbon::parse('2026-06-30'),
        );

        $totals = $this->calculator->totalsFromLessons($lessons);

        $this->assertSame(2, $lessons->count());
        $this->assertSame(4000, $totals['revenue']);
        $this->assertSame(1000, $totals['expenses']);
        $this->assertSame(3000, $totals['profit']);
    }

    public function test_group_breakdown_marks_all_students_paid_in_simulated_mode(): void
    {
        [$group, $course, $teacher, $students] = $this->seedGroupWithStudents(2);

        $students[0]->update(['tuition_fee' => 8000, 'name' => 'Alice Paid']);
        $students[1]->update(['tuition_fee' => 8000, 'name' => 'Bob Debtor']);

        $this->createCompletedLesson($group, $course, $teacher->id, '2026-06-10 10:00:00');

        $from = Carbon::parse('2026-06-01');
        $to = Carbon::parse('2026-06-30');
        $breakdown = $this->calculator->groupBreakdown(
            $this->calculator->completedLessons($from, $to),
            $from,
            $to,
        );

        $this->assertCount(1, $breakdown);
        $this->assertSame(2000, $breakdown[0]['revenue']);
        $this->assertCount(2, $breakdown[0]['students_paid']);
        $this->assertSame([], $breakdown[0]['students_debtors']);
    }

    public function test_group_breakdown_splits_paid_and_debtors_in_payments_mode(): void
    {
        config(['profit.revenue_mode' => 'payments']);

        [$group, $course, $teacher, $students] = $this->seedGroupWithStudents(2);

        $students[0]->update(['tuition_fee' => 8000, 'name' => 'Alice Paid']);
        $students[1]->update(['tuition_fee' => 8000, 'name' => 'Bob Debtor']);

        $this->createCompletedLesson($group, $course, $teacher->id, '2026-06-10 10:00:00');

        Payment::create([
            'student_id' => $students[0]->id,
            'amount' => 2000,
            'paid_at' => '2026-06-11 10:00:00',
        ]);

        $from = Carbon::parse('2026-06-01');
        $to = Carbon::parse('2026-06-30');
        $breakdown = $this->calculator->groupBreakdown(
            $this->calculator->completedLessons($from, $to),
            $from,
            $to,
        );

        $this->assertCount(1, $breakdown[0]['students_paid']);
        $this->assertCount(1, $breakdown[0]['students_debtors']);
        $this->assertSame('Bob Debtor', $breakdown[0]['students_debtors'][0]['student_name']);
    }

    /**
     * @return array{0: Group, 1: Course, 2: User, 3: list<User>}
     */
    private function seedGroupWithStudents(int $count): array
    {
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $group = Group::factory()->active()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 10,
        ]);

        $course = Course::factory()->create();
        $students = StudentFactory::new()->count($count)->create(['tuition_fee' => 8000]);

        foreach ($students as $student) {
            $group->students()->attach($student->id);
        }

        return [$group, $course, $teacher, $students->all()];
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
