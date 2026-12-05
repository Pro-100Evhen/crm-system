<?php

namespace App\Services;

use App\Models\AttendanceRecord;
use App\Models\Lesson;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class DashboardAttendanceStatsService
{
    public function rateForPeriod(
        Carbon $start,
        Carbon $end,
        ?Carbon $now = null,
        array $filters = [],
    ): ?int {
        $counts = $this->countsForPeriod($start, $end, $now, $filters);

        if ($counts['total'] === 0) {
            return null;
        }

        return (int) round(($counts['attended'] / $counts['total']) * 100);
    }

    public function countsForPeriod(
        Carbon $start,
        Carbon $end,
        ?Carbon $now = null,
        array $filters = [],
    ): array {
        $now ??= now();

        $row = $this->baseQuery($start, $end, $now, $filters)
            ->selectRaw(
                'SUM(CASE WHEN attendance_records.status IN (?, ?) THEN 1 ELSE 0 END) as attended, COUNT(*) as total',
                [AttendanceRecord::STATUS_PRESENT, AttendanceRecord::STATUS_LATE],
            )
            ->first();

        return [
            'attended' => (int) ($row->attended ?? 0),
            'total' => (int) ($row->total ?? 0),
        ];
    }

    public function statusCountsForPeriod(
        Carbon $start,
        Carbon $end,
        ?Carbon $now = null,
        array $filters = [],
    ): array {
        $now ??= now();

        $row = $this->allStatusesQuery($start, $end, $now, $filters)
            ->selectRaw(
                'SUM(CASE WHEN attendance_records.status = ? THEN 1 ELSE 0 END) as present,
                 SUM(CASE WHEN attendance_records.status = ? THEN 1 ELSE 0 END) as late,
                 SUM(CASE WHEN attendance_records.status = ? THEN 1 ELSE 0 END) as absent,
                 SUM(CASE WHEN attendance_records.status = ? THEN 1 ELSE 0 END) as excused',
                [
                    AttendanceRecord::STATUS_PRESENT,
                    AttendanceRecord::STATUS_LATE,
                    AttendanceRecord::STATUS_ABSENT,
                    AttendanceRecord::STATUS_EXCUSED,
                ],
            )
            ->first();

        return [
            'present' => (int) ($row->present ?? 0),
            'late' => (int) ($row->late ?? 0),
            'absent' => (int) ($row->absent ?? 0),
            'excused' => (int) ($row->excused ?? 0),
        ];
    }

    public function countIncompleteJournals(
        Carbon $start,
        Carbon $end,
        ?Carbon $now = null,
        array $filters = [],
    ): int {
        $now ??= now();

        $lessons = $this->pastLessonsQuery($start, $end, $now, $filters)
            ->withCount('attendanceRecords')
            ->with(['group' => fn ($q) => $q->withCount('activeStudents')])
            ->get(['id', 'group_id']);

        $incomplete = 0;

        foreach ($lessons as $lesson) {
            $expected = (int) ($lesson->group?->active_students_count ?? 0);
            if ($expected === 0) {
                continue;
            }

            if ($lesson->attendance_records_count < $expected) {
                $incomplete++;
            }
        }

        return $incomplete;
    }

    public function groupIdsWithLessonsInPeriod(
        Carbon $start,
        Carbon $end,
        ?Carbon $now = null,
        array $filters = [],
    ): array {
        $now ??= now();

        return $this->pastLessonsQuery($start, $end, $now, $filters)
            ->distinct()
            ->pluck('group_id')
            ->map(fn ($id) => (int) $id)
            ->all();
    }

    private function baseQuery(
        Carbon $start,
        Carbon $end,
        Carbon $now,
        array $filters = [],
    ): Builder {
        return AttendanceRecord::query()
            ->join('lessons', 'lessons.id', '=', 'attendance_records.lesson_id')
            ->whereBetween('lessons.start_time', [$start, $end])
            ->where('lessons.start_time', '<', $now)
            ->where('lessons.status', '!=', Lesson::STATUS_CANCELLED)
            ->where('lessons.is_closed', false)
            ->whereIn('attendance_records.status', [
                AttendanceRecord::STATUS_PRESENT,
                AttendanceRecord::STATUS_ABSENT,
                AttendanceRecord::STATUS_LATE,
            ])
            ->when(! empty($filters['group_id']), fn (Builder $q) => $q->where('lessons.group_id', (int) $filters['group_id']))
            ->when(! empty($filters['teacher_id']), fn (Builder $q) => $q->where(function (Builder $inner) use ($filters): void {
                $teacherId = (int) $filters['teacher_id'];
                $inner->where('lessons.teacher_id', $teacherId)
                    ->orWhereExists(function ($sub) use ($teacherId): void {
                        $sub->select(DB::raw(1))
                            ->from('groups')
                            ->whereColumn('groups.id', 'lessons.group_id')
                            ->where('groups.teacher_id', $teacherId);
                    });
            }))
            ->when(! empty($filters['course_id']), fn (Builder $q) => $q->where('lessons.course_id', (int) $filters['course_id']));
    }

    private function allStatusesQuery(
        Carbon $start,
        Carbon $end,
        Carbon $now,
        array $filters = [],
    ): Builder {
        return AttendanceRecord::query()
            ->join('lessons', 'lessons.id', '=', 'attendance_records.lesson_id')
            ->whereBetween('lessons.start_time', [$start, $end])
            ->where('lessons.start_time', '<', $now)
            ->where('lessons.status', '!=', Lesson::STATUS_CANCELLED)
            ->where('lessons.is_closed', false)
            ->when(! empty($filters['group_id']), fn (Builder $q) => $q->where('lessons.group_id', (int) $filters['group_id']))
            ->when(! empty($filters['teacher_id']), fn (Builder $q) => $q->where(function (Builder $inner) use ($filters): void {
                $teacherId = (int) $filters['teacher_id'];
                $inner->where('lessons.teacher_id', $teacherId)
                    ->orWhereExists(function ($sub) use ($teacherId): void {
                        $sub->select(DB::raw(1))
                            ->from('groups')
                            ->whereColumn('groups.id', 'lessons.group_id')
                            ->where('groups.teacher_id', $teacherId);
                    });
            }))
            ->when(! empty($filters['course_id']), fn (Builder $q) => $q->where('lessons.course_id', (int) $filters['course_id']));
    }

    private function pastLessonsQuery(
        Carbon $start,
        Carbon $end,
        Carbon $now,
        array $filters = [],
    ): Builder {
        return Lesson::query()
            ->whereBetween('start_time', [$start, $end])
            ->where('start_time', '<', $now)
            ->where('status', '!=', Lesson::STATUS_CANCELLED)
            ->where('is_closed', false)
            ->when(! empty($filters['group_id']), fn (Builder $q) => $q->where('group_id', (int) $filters['group_id']))
            ->when(! empty($filters['teacher_id']), fn (Builder $q) => $q->forEffectiveTeacher((int) $filters['teacher_id']))
            ->when(! empty($filters['course_id']), fn (Builder $q) => $q->where('course_id', (int) $filters['course_id']));
    }
}
