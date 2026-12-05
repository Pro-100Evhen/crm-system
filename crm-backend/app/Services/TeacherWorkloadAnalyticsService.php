<?php

namespace App\Services;

use App\Models\Lesson;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;

class TeacherWorkloadAnalyticsService
{
    public const PERIOD_WEEK = 'week';

    public const PERIOD_MONTH = 'month';

    /**
     * @return array{from: Carbon, to: Carbon}
     */
    public function resolvePeriodBounds(string $period, ?Carbon $anchor = null): array
    {
        $anchor ??= now();

        if ($period === self::PERIOD_MONTH) {
            return [
                'from' => $anchor->copy()->startOfMonth(),
                'to' => $anchor->copy()->endOfMonth(),
            ];
        }

        return [
            'from' => $anchor->copy()->startOfWeek(Carbon::MONDAY),
            'to' => $anchor->copy()->endOfWeek(Carbon::MONDAY),
        ];
    }

    public function countForTeacher(int $teacherId, Carbon $from, Carbon $to): int
    {
        return (int) $this->baseWorkloadQuery($from, $to)
            ->whereRaw('COALESCE(lessons.teacher_id, groups.teacher_id) = ?', [$teacherId])
            ->count('lessons.id');
    }

    /**
     * @return array{
     *     period: string,
     *     from: string,
     *     to: string,
     *     total_lessons: int,
     *     total_hours: float,
     *     teachers: list<array{teacher_id: int, teacher_name: string, lessons_count: int, hours: float}>,
     *     unassigned_lessons: int
     * }
     */
    public function summaryForPeriod(string $period, ?Carbon $anchor = null): array
    {
        ['from' => $from, 'to' => $to] = $this->resolvePeriodBounds($period, $anchor);

        $countsByTeacher = $this->baseWorkloadQuery($from, $to)
            ->selectRaw('COALESCE(lessons.teacher_id, groups.teacher_id) as effective_teacher_id')
            ->selectRaw('COUNT(lessons.id) as lessons_count')
            ->groupBy('effective_teacher_id')
            ->get();

        $hoursByTeacher = $this->hoursByTeacherForActiveGroups($from, $to);

        $unassigned = 0;
        $byId = [];

        foreach ($countsByTeacher as $row) {
            $teacherId = $row->effective_teacher_id !== null ? (int) $row->effective_teacher_id : null;
            $count = (int) $row->lessons_count;

            if ($teacherId === null) {
                $unassigned += $count;

                continue;
            }

            $byId[$teacherId] = ($byId[$teacherId] ?? 0) + $count;
        }

        $teacherIds = array_unique(array_merge(array_keys($byId), array_keys($hoursByTeacher)));

        $names = User::query()
            ->whereIn('id', $teacherIds)
            ->pluck('name', 'id');

        $teachers = collect($teacherIds)
            ->map(fn (int $id): array => [
                'teacher_id' => $id,
                'teacher_name' => (string) ($names[$id] ?? 'Викладач #'.$id),
                'lessons_count' => (int) ($byId[$id] ?? 0),
                'hours' => (float) ($hoursByTeacher[$id] ?? 0.0),
            ])
            ->sortByDesc('hours')
            ->values()
            ->all();

        $total = (int) array_sum($byId) + $unassigned;
        $totalHours = round(array_sum($hoursByTeacher), 1);

        return [
            'period' => $period,
            'from' => $from->toIso8601String(),
            'to' => $to->toIso8601String(),
            'total_lessons' => $total,
            'total_hours' => $totalHours,
            'teachers' => $teachers,
            'unassigned_lessons' => $unassigned,
        ];
    }

    public function hoursForTeacherActiveGroups(int $teacherId, Carbon $from, Carbon $to): float
    {
        return (float) ($this->hoursByTeacherForActiveGroups($from, $to)[$teacherId] ?? 0.0);
    }

    /**
     * @return array<int, float>
     */
    private function hoursByTeacherForActiveGroups(Carbon $from, Carbon $to): array
    {
        $lessons = $this->baseWorkloadQuery($from, $to)
            ->where('groups.status', 'active')
            ->whereNotNull('groups.teacher_id')
            ->select(['lessons.start_time', 'lessons.end_time'])
            ->selectRaw('groups.teacher_id as group_teacher_id')
            ->get();

        $minutesByTeacher = [];

        foreach ($lessons as $lesson) {
            $teacherId = (int) $lesson->group_teacher_id;
            $start = Carbon::parse($lesson->start_time);
            $end = Carbon::parse($lesson->end_time);
            $minutesByTeacher[$teacherId] = ($minutesByTeacher[$teacherId] ?? 0) + $start->diffInMinutes($end);
        }

        $hoursByTeacher = [];
        foreach ($minutesByTeacher as $teacherId => $minutes) {
            $hoursByTeacher[$teacherId] = round($minutes / 60, 1);
        }

        return $hoursByTeacher;
    }

    /**
     * @return array{
     *     teacher_id: int,
     *     period: string,
     *     from: string,
     *     to: string,
     *     lessons_count: int,
     *     rate: float,
     *     total_salary: float,
     *     currency: string
     * }
     */
    public function salaryPreview(
        int $teacherId,
        string $period,
        float $rate,
        ?Carbon $anchor = null,
    ): array {
        ['from' => $from, 'to' => $to] = $this->resolvePeriodBounds($period, $anchor);
        $lessonsCount = $this->countForTeacher($teacherId, $from, $to);
        $totalSalary = round($lessonsCount * $rate, 2);

        return [
            'teacher_id' => $teacherId,
            'period' => $period,
            'from' => $from->toIso8601String(),
            'to' => $to->toIso8601String(),
            'lessons_count' => $lessonsCount,
            'rate' => $rate,
            'total_salary' => $totalSalary,
            'currency' => 'UAH',
        ];
    }

    private function baseWorkloadQuery(Carbon $from, Carbon $to): Builder
    {
        return Lesson::query()
            ->join('groups', 'groups.id', '=', 'lessons.group_id')
            ->whereBetween('lessons.start_time', [$from, $to])
            ->where('lessons.is_closed', false)
            ->whereNotIn('lessons.status', [
                Lesson::STATUS_CANCELLED,
                Lesson::STATUS_CLOSED,
            ]);
    }
}
