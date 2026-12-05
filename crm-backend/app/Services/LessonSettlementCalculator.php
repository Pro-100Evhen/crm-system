<?php

namespace App\Services;

use App\Models\Lesson;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class LessonSettlementCalculator
{
    public function isSimulatedMode(): bool
    {
        return config('profit.revenue_mode', 'simulated') === 'simulated';
    }

    public function teacherRatePerLesson(): int
    {
        return (int) config('profit.default_teacher_rate_per_lesson', 500);
    }

    public function perLessonStudentFee(User $student): int
    {
        $monthly = (float) ($student->tuition_fee ?? config('profit.default_monthly_tuition', 8000));
        $lessonsPerMonth = max(1, (int) config('profit.lessons_per_month', 8));

        return (int) round($monthly / $lessonsPerMonth);
    }

    /**
     * @return Builder<Lesson>
     */
    public function completedLessonsQuery(Carbon $from, Carbon $to, ?Carbon $now = null): Builder
    {
        $now ??= now();

        return Lesson::query()
            ->select(['lessons.id', 'lessons.group_id', 'lessons.end_time'])
            ->with([
                'group:id,name,teacher_id',
                'group.students:id,name,tuition_fee',
                'group.teacher:id,name',
            ])
            ->whereBetween('lessons.end_time', [$from, $to])
            ->where('lessons.end_time', '<', $now)
            ->where('lessons.status', '!=', Lesson::STATUS_CANCELLED)
            ->where(function ($query): void {
                $query->where('lessons.is_closed', false)->orWhereNull('lessons.is_closed');
            });
    }

    /**
     * @return EloquentCollection<int, Lesson>
     */
    public function completedLessons(Carbon $from, Carbon $to): EloquentCollection
    {
        return $this->completedLessonsQuery($from, $to)->get();
    }

    /**
     * @param  EloquentCollection<int, Lesson>  $lessons
     * @return EloquentCollection<int, Lesson>
     */
    public function filterLessonsInRange(
        EloquentCollection $lessons,
        Carbon $from,
        Carbon $to,
    ): EloquentCollection {
        return $lessons->filter(
            fn (Lesson $lesson) => $lesson->end_time !== null
                && $lesson->end_time->gte($from)
                && $lesson->end_time->lte($to),
        )->values();
    }

    /**
     * @return array{revenue: int, expenses: int, profit: int}
     */
    public function financeTotalsForRange(Carbon $from, Carbon $to): array
    {
        if ($this->isSimulatedMode()) {
            return $this->totalsFromLessons($this->completedLessons($from, $to));
        }

        $revenue = (int) Payment::query()
            ->whereBetween('paid_at', [$from, $to])
            ->sum('amount');

        return [
            'revenue' => $revenue,
            'expenses' => 0,
            'profit' => $revenue,
        ];
    }

    /**
     * @return array{revenue: int, expenses: int, profit: int}
     */
    public function totalsFromLessons(EloquentCollection $lessons): array
    {
        $revenue = 0;
        $expenses = 0;

        foreach ($lessons as $lesson) {
            $group = $lesson->group;
            if ($group === null) {
                continue;
            }

            foreach ($group->students as $student) {
                $revenue += $this->perLessonStudentFee($student);
            }

            $expenses += $this->teacherRatePerLesson();
        }

        return [
            'revenue' => $revenue,
            'expenses' => $expenses,
            'profit' => $revenue - $expenses,
        ];
    }

    /**
     * @return Collection<int, float>
     */
    public function paymentsByStudent(Carbon $from, Carbon $to): Collection
    {
        return Payment::query()
            ->whereBetween('paid_at', [$from, $to])
            ->selectRaw('student_id, SUM(amount) as total')
            ->groupBy('student_id')
            ->pluck('total', 'student_id')
            ->map(fn ($total) => (float) $total);
    }

    /**
     * @return list<array{
     *     group_id: int,
     *     group_name: string,
     *     teacher_id: int|null,
     *     teacher_name: string|null,
     *     revenue: int,
     *     expenses: int,
     *     profit: int,
     *     completed_lessons: int,
     *     teacher_salary: int,
     *     students_paid: list<array{student_id: int, student_name: string, paid_amount: int, expected_amount: int}>,
     *     students_debtors: list<array{student_id: int, student_name: string, paid_amount: int, expected_amount: int, debt_amount: int}>
     * }>
     */
    public function groupBreakdown(EloquentCollection $lessons, Carbon $from, Carbon $to): array
    {
        $payments = $this->isSimulatedMode()
            ? collect()
            : $this->paymentsByStudent($from, $to);
        $byGroup = [];

        foreach ($lessons as $lesson) {
            $group = $lesson->group;
            if ($group === null) {
                continue;
            }

            $groupId = (int) $group->id;

            if (! isset($byGroup[$groupId])) {
                $teacher = $group->teacher;
                $byGroup[$groupId] = [
                    'group_id' => $groupId,
                    'group_name' => (string) $group->name,
                    'teacher_id' => $group->teacher_id !== null ? (int) $group->teacher_id : null,
                    'teacher_name' => $teacher?->name,
                    'revenue' => 0,
                    'expenses' => 0,
                    'profit' => 0,
                    'completed_lessons' => 0,
                    'teacher_salary' => 0,
                    'student_expected' => [],
                ];
            }

            $byGroup[$groupId]['completed_lessons']++;
            $byGroup[$groupId]['expenses'] += $this->teacherRatePerLesson();
            $byGroup[$groupId]['teacher_salary'] += $this->teacherRatePerLesson();

            foreach ($group->students as $student) {
                $studentId = (int) $student->id;
                $fee = $this->perLessonStudentFee($student);
                $byGroup[$groupId]['revenue'] += $fee;
                $byGroup[$groupId]['student_expected'][$studentId] = [
                    'student_id' => $studentId,
                    'student_name' => (string) $student->name,
                    'expected_amount' => ($byGroup[$groupId]['student_expected'][$studentId]['expected_amount'] ?? 0) + $fee,
                ];
            }
        }

        $result = [];

        foreach ($byGroup as $row) {
            $studentsPaid = [];
            $studentsDebtors = [];

            foreach ($row['student_expected'] as $studentId => $studentRow) {
                $expected = (int) $studentRow['expected_amount'];
                if ($expected <= 0) {
                    continue;
                }

                $actualPaid = (int) round((float) ($payments[$studentId] ?? 0));

                if ($this->isSimulatedMode()) {
                    // У режимі симуляції завершене заняття = погашене нарахування.
                    $studentsPaid[] = [
                        'student_id' => (int) $studentId,
                        'student_name' => $studentRow['student_name'],
                        'paid_amount' => $expected,
                        'expected_amount' => $expected,
                    ];

                    continue;
                }

                $entry = [
                    'student_id' => (int) $studentId,
                    'student_name' => $studentRow['student_name'],
                    'paid_amount' => $actualPaid,
                    'expected_amount' => $expected,
                ];

                if ($actualPaid >= $expected) {
                    $studentsPaid[] = $entry;
                } else {
                    $studentsDebtors[] = [
                        ...$entry,
                        'debt_amount' => $expected - $actualPaid,
                    ];
                }
            }

            usort($studentsPaid, fn (array $a, array $b) => strcmp($a['student_name'], $b['student_name']));
            usort($studentsDebtors, fn (array $a, array $b) => strcmp($a['student_name'], $b['student_name']));

            $revenue = (int) $row['revenue'];
            $expenses = (int) $row['expenses'];

            $result[] = [
                'group_id' => $row['group_id'],
                'group_name' => $row['group_name'],
                'teacher_id' => $row['teacher_id'],
                'teacher_name' => $row['teacher_name'],
                'revenue' => $revenue,
                'expenses' => $expenses,
                'profit' => $revenue - $expenses,
                'completed_lessons' => (int) $row['completed_lessons'],
                'teacher_salary' => (int) $row['teacher_salary'],
                'students_paid' => $studentsPaid,
                'students_debtors' => $studentsDebtors,
            ];
        }

        usort($result, fn (array $a, array $b) => strcmp($a['group_name'], $b['group_name']));

        return $result;
    }
}
