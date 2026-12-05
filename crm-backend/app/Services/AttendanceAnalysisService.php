<?php

namespace App\Services;

use App\Models\AttendanceRecord;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class AttendanceAnalysisService
{
    /** @var list<string> */
    private readonly array $lateModes;

    private int $systematicLateThreshold;

    private int $systematicLateDays;

    private int $consecutiveAbsentCount;

    private int $consecutiveLateCount;

    public function __construct(
        ?int $systematicLateThreshold = null,
        ?int $systematicLateDays = null,
        ?int $consecutiveAbsentCount = null,
        ?int $consecutiveLateCount = null,
    ) {
        $this->lateModes = config('attendance.late_modes', ['today', 'consecutive', 'systematic']);
        $this->systematicLateThreshold = $systematicLateThreshold
            ?? (int) config('attendance.systematic_late_threshold', 3);
        $this->systematicLateDays = $systematicLateDays
            ?? (int) config('attendance.systematic_late_days', 30);
        $this->consecutiveAbsentCount = $consecutiveAbsentCount
            ?? (int) config('attendance.consecutive_absent_count', 2);
        $this->consecutiveLateCount = $consecutiveLateCount
            ?? (int) config('attendance.consecutive_late_count', 2);
    }

    /**
     * @return list<array{
     *     kind: 'consecutive_absent',
     *     student_id: int,
     *     student_name: string,
     *     group_id: int,
     *     group_name: string,
     *     consecutive_count: int,
     * }>
     */
    public function findConsecutiveAbsences(?int $requiredCount = null): array
    {
        $requiredCount ??= $this->consecutiveAbsentCount;

        return $this->findConsecutiveByStatus(AttendanceRecord::STATUS_ABSENT, 'consecutive_absent', $requiredCount);
    }

    /**
     * @return list<array{
     *     kind: 'consecutive_late',
     *     student_id: int,
     *     student_name: string,
     *     group_id: int,
     *     group_name: string,
     *     consecutive_count: int,
     * }>
     */
    public function findConsecutiveLateArrivals(?int $requiredCount = null): array
    {
        $requiredCount ??= $this->consecutiveLateCount;

        return $this->findConsecutiveByStatus(AttendanceRecord::STATUS_LATE, 'consecutive_late', $requiredCount);
    }

    /**
     * @return list<array{
     *     kind: 'late_today',
     *     student_id: int,
     *     student_name: string,
     *     group_id: int,
     *     group_name: string,
     * }>
     */
    public function findTodayLateArrivals(?Carbon $date = null): array
    {
        $date ??= Carbon::today();

        return $this->mapLateRecords(
            AttendanceRecord::query()
                ->where('status', AttendanceRecord::STATUS_LATE)
                ->whereHas('lesson', fn ($query) => $query->whereDate('start_time', $date))
                ->with(['student', 'lesson.group'])
                ->get(),
            'late_today',
        );
    }

    /**
     * @return list<array{
     *     kind: 'systematic_late',
     *     student_id: int,
     *     student_name: string,
     *     group_id: int,
     *     group_name: string,
     *     late_count: int,
     *     period_days: int,
     * }>
     */
    public function findSystematicLateArrivals(): array
    {
        $since = Carbon::now()->subDays($this->systematicLateDays);
        $alerts = [];

        User::students()
            ->where('status', 'active')
            ->with('enrolledGroups')
            ->each(function (User $student) use ($since, &$alerts): void {
                foreach ($student->enrolledGroups as $group) {
                    $lateCount = AttendanceRecord::query()
                        ->where('student_id', $student->id)
                        ->where('status', AttendanceRecord::STATUS_LATE)
                        ->whereHas('lesson', fn ($query) => $query
                            ->where('group_id', $group->id)
                            ->where('start_time', '>=', $since))
                        ->count();

                    if ($lateCount >= $this->systematicLateThreshold) {
                        $alerts[] = [
                            'kind' => 'systematic_late',
                            'student_id' => $student->id,
                            'student_name' => $student->name,
                            'group_id' => $group->id,
                            'group_name' => $group->name,
                            'late_count' => $lateCount,
                            'period_days' => $this->systematicLateDays,
                        ];
                    }
                }
            });

        return $alerts;
    }

    /**
     * @return array{
     *     absent: list<array<string, mixed>>,
     *     late_today: list<array<string, mixed>>,
     *     consecutive_late: list<array<string, mixed>>,
     *     systematic_late: list<array<string, mixed>>,
     * }
     */
    public function getDeduplicatedAlerts(): array
    {
        $absent = $this->findConsecutiveAbsences();

        $lateToday = $this->lateModeEnabled('today')
            ? $this->findTodayLateArrivals()
            : [];

        $consecutiveLate = $this->lateModeEnabled('consecutive')
            ? $this->findConsecutiveLateArrivals()
            : [];

        $systematicLate = $this->lateModeEnabled('systematic')
            ? $this->findSystematicLateArrivals()
            : [];

        return [
            'absent' => $absent,
            'late_today' => $this->filterLateAlertsExcludedByAbsences($lateToday, $absent),
            'consecutive_late' => $this->filterLateAlertsExcludedByAbsences($consecutiveLate, $absent),
            'systematic_late' => $this->filterLateAlertsExcludedByAbsences($systematicLate, $absent),
        ];
    }

    private function lateModeEnabled(string $mode): bool
    {
        return in_array($mode, $this->lateModes, true);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function findConsecutiveByStatus(string $status, string $kind, int $requiredCount): array
    {
        if ($requiredCount < 2) {
            return [];
        }

        $alerts = [];

        User::students()
            ->where('status', 'active')
            ->with('enrolledGroups')
            ->each(function (User $student) use ($status, $kind, $requiredCount, &$alerts): void {
                foreach ($student->enrolledGroups as $group) {
                    if ($this->studentHasConsecutiveStatusOnRecentLessons($student, $group, $status, $requiredCount)) {
                        $alerts[] = [
                            'kind' => $kind,
                            'student_id' => $student->id,
                            'student_name' => $student->name,
                            'group_id' => $group->id,
                            'group_name' => $group->name,
                            'consecutive_count' => $requiredCount,
                        ];
                    }
                }
            });

        return $alerts;
    }

    /**
     * Шукає серію з N однакових статусів на останніх заняттях групи (від новіших до старіших).
     * Опоздання / присутність / відсутній запис скидають лічильник — не блокують попередню серію пропусків.
     */
    private function studentHasConsecutiveStatusOnRecentLessons(
        User $student,
        Group $group,
        string $status,
        int $requiredCount,
    ): bool {
        $lessons = Lesson::query()
            ->where('group_id', $group->id)
            ->where('start_time', '<=', Carbon::now())
            ->whereNotIn('status', [Lesson::STATUS_CANCELLED, Lesson::STATUS_CLOSED])
            ->orderByDesc('start_time')
            ->limit(30)
            ->get(['id']);

        if ($lessons->isEmpty()) {
            return false;
        }

        $records = AttendanceRecord::query()
            ->where('student_id', $student->id)
            ->whereIn('lesson_id', $lessons->pluck('id'))
            ->get()
            ->keyBy('lesson_id');

        $streak = 0;

        foreach ($lessons as $lesson) {
            $record = $records->get($lesson->id);

            if ($record !== null && $record->status === $status) {
                $streak++;
                if ($streak >= $requiredCount) {
                    return true;
                }

                continue;
            }

            $streak = 0;
        }

        return false;
    }

    /**
     * @param  list<array<string, mixed>>  $lateAlerts
     * @param  list<array<string, mixed>>  $absentAlerts
     * @return list<array<string, mixed>>
     */
    private function filterLateAlertsExcludedByAbsences(array $lateAlerts, array $absentAlerts): array
    {
        if ($absentAlerts === []) {
            return $lateAlerts;
        }

        $absentKeys = [];
        foreach ($absentAlerts as $alert) {
            $absentKeys[$this->alertPairKey($alert)] = true;
        }

        return array_values(array_filter(
            $lateAlerts,
            fn (array $alert): bool => ! isset($absentKeys[$this->alertPairKey($alert)]),
        ));
    }

    /**
     * @param  array{student_id: int, group_id: int}  $alert
     */
    private function alertPairKey(array $alert): string
    {
        return "{$alert['student_id']}:{$alert['group_id']}";
    }

    /**
     * @param  Collection<int, AttendanceRecord>  $records
     * @return list<array{
     *     kind: string,
     *     student_id: int,
     *     student_name: string,
     *     group_id: int,
     *     group_name: string,
     * }>
     */
    private function mapLateRecords(Collection $records, string $kind): array
    {
        $alerts = [];
        $seen = [];

        foreach ($records as $record) {
            $student = $record->student;
            $group = $record->lesson?->group;

            if ($student === null || $group === null) {
                continue;
            }

            $key = "{$student->id}:{$group->id}:{$kind}";
            if (isset($seen[$key])) {
                continue;
            }

            $seen[$key] = true;
            $alerts[] = [
                'kind' => $kind,
                'student_id' => $student->id,
                'student_name' => $student->name,
                'group_id' => $group->id,
                'group_name' => $group->name,
            ];
        }

        return $alerts;
    }
}
