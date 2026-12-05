<?php

namespace App\Services;

use App\Models\AttendanceRecord;
use App\Models\Group;
use App\Models\GroupWaitlistEntry;
use App\Models\Lesson;
use App\Models\Payment;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class GroupRosterMetricsService
{
    public function __construct(
        private readonly LessonSettlementCalculator $settlement,
    ) {}

    /**
     * @return array{
     *     total_lessons: int,
     *     completed_lessons: int,
     *     active_students: int,
     *     waitlist_count: int,
     *     has_open_spots: bool
     * }
     */
    public function groupSummary(Group $group): array
    {
        $now = now();
        $lessonQuery = Lesson::query()
            ->where('group_id', $group->id)
            ->where('status', '!=', Lesson::STATUS_CANCELLED);

        $totalLessons = (clone $lessonQuery)->count();
        $completedLessons = (clone $lessonQuery)
            ->where('end_time', '<', $now)
            ->count();

        $activeStudents = $group->activeStudents()->count();
        $waitlistCount = GroupWaitlistEntry::query()->where('group_id', $group->id)->count();
        $maxStudents = (int) ($group->max_students ?? 0);

        return [
            'total_lessons' => $totalLessons,
            'completed_lessons' => $completedLessons,
            'active_students' => $activeStudents,
            'waitlist_count' => $waitlistCount,
            'has_open_spots' => $maxStudents > 0 && $activeStudents < $maxStudents,
        ];
    }

    /**
     * @return array{
     *     attendance_rate: int|null,
     *     absences_count: int,
     *     payment_status: string,
     *     balance: float,
     *     monthly_fee: float|null
     * }
     */
    public function studentMetrics(User $student, Group $group, ?Carbon $periodStart = null, ?Carbon $periodEnd = null): array
    {
        $periodStart ??= now()->startOfMonth();
        $periodEnd ??= now()->endOfMonth();
        $now = now();

        $monthlyFee = $this->resolveMonthlyFee($student, $group);

        $attendanceRow = AttendanceRecord::query()
            ->join('lessons', 'lessons.id', '=', 'attendance_records.lesson_id')
            ->where('attendance_records.student_id', $student->id)
            ->where('lessons.group_id', $group->id)
            ->whereBetween('lessons.start_time', [$periodStart, $periodEnd])
            ->where('lessons.start_time', '<', $now)
            ->where('lessons.status', '!=', Lesson::STATUS_CANCELLED)
            ->where(function ($query): void {
                $query->where('lessons.is_closed', false)->orWhereNull('lessons.is_closed');
            })
            ->whereIn('attendance_records.status', [
                AttendanceRecord::STATUS_PRESENT,
                AttendanceRecord::STATUS_ABSENT,
                AttendanceRecord::STATUS_LATE,
            ])
            ->selectRaw(
                'SUM(CASE WHEN attendance_records.status IN (?, ?) THEN 1 ELSE 0 END) as attended, COUNT(*) as total, SUM(CASE WHEN attendance_records.status = ? THEN 1 ELSE 0 END) as absences',
                [AttendanceRecord::STATUS_PRESENT, AttendanceRecord::STATUS_LATE, AttendanceRecord::STATUS_ABSENT],
            )
            ->first();

        $attended = (int) ($attendanceRow->attended ?? 0);
        $total = (int) ($attendanceRow->total ?? 0);
        $absences = (int) ($attendanceRow->absences ?? 0);
        $attendanceRate = $total > 0 ? (int) round(($attended / $total) * 100) : null;

        $expectedAmount = $this->expectedMonthlyAmount($student, $group, $periodStart, $periodEnd);
        $paidAmount = $this->paidAmountForPeriod($student, $periodStart, $periodEnd);

        if ($this->settlement->isSimulatedMode()) {
            $paymentStatus = $expectedAmount <= 0 ? 'pending' : 'paid';
            $balance = 0.0;
        } else {
            if ($paidAmount >= $expectedAmount && $expectedAmount > 0) {
                $paymentStatus = 'paid';
            } elseif ($paidAmount > 0) {
                $paymentStatus = 'pending';
            } elseif ($expectedAmount > 0 && $now->gt($periodStart->copy()->addDays(7))) {
                $paymentStatus = 'overdue';
            } else {
                $paymentStatus = 'pending';
            }
            $balance = round($paidAmount - $expectedAmount, 2);
        }

        return [
            'attendance_rate' => $attendanceRate,
            'absences_count' => $absences,
            'payment_status' => $paymentStatus,
            'balance' => $balance,
            'monthly_fee' => $monthlyFee,
        ];
    }

    public function resolveMonthlyFee(User $student, Group $group): ?float
    {
        $pivotFee = $student->pivot?->monthly_fee ?? null;
        if ($pivotFee !== null) {
            return (float) $pivotFee;
        }

        if ($student->tuition_fee !== null) {
            return (float) $student->tuition_fee;
        }

        return (float) config('profit.default_monthly_tuition', 8000);
    }

    private function expectedMonthlyAmount(User $student, Group $group, Carbon $from, Carbon $to): float
    {
        if ($this->settlement->isSimulatedMode()) {
            $lessons = $this->settlement->completedLessonsQuery($from, $to)
                ->where('lessons.group_id', $group->id)
                ->count();

            return $lessons * $this->settlement->perLessonStudentFee($student);
        }

        return $this->resolveMonthlyFee($student, $group) ?? 0.0;
    }

    private function paidAmountForPeriod(User $student, Carbon $from, Carbon $to): float
    {
        return (float) Payment::query()
            ->where('student_id', $student->id)
            ->whereBetween('paid_at', [$from, $to])
            ->sum('amount');
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    public function studentAttendanceHistory(User $student, Group $group, int $limit = 100): Collection
    {
        return AttendanceRecord::query()
            ->with([
                'lesson:id,group_id,start_time,end_time,lesson_number,course_id',
                'lesson.course:id,name',
            ])
            ->where('attendance_records.student_id', $student->id)
            ->join('lessons', 'lessons.id', '=', 'attendance_records.lesson_id')
            ->where('lessons.group_id', $group->id)
            ->orderByDesc('lessons.start_time')
            ->limit($limit)
            ->get(['attendance_records.*'])
            ->map(function (AttendanceRecord $record) {
                $lesson = $record->lesson;
                $lessonTitle = null;
                if ($lesson !== null) {
                    if ($lesson->lesson_number !== null) {
                        $lessonTitle = 'Заняття '.$lesson->lesson_number;
                    } elseif ($lesson->relationLoaded('course') && $lesson->course !== null) {
                        $lessonTitle = $lesson->course->name;
                    }
                }

                return [
                    'lesson_id' => $record->lesson_id,
                    'lesson_title' => $lessonTitle,
                    'start_time' => $lesson?->start_time?->toIso8601String(),
                    'status' => $record->status,
                    'grade' => $record->grade,
                ];
            });
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    public function studentPaymentHistory(User $student, int $limit = 100): Collection
    {
        return Payment::query()
            ->where('student_id', $student->id)
            ->orderByDesc('paid_at')
            ->limit($limit)
            ->get()
            ->map(fn (Payment $payment) => [
                'id' => $payment->id,
                'amount' => (float) $payment->amount,
                'paid_at' => $payment->paid_at?->toIso8601String(),
            ]);
    }
}
