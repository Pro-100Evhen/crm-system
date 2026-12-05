<?php

namespace App\Services;

use App\Models\Group;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class DashboardTopTeachersService
{
    public function __construct(
        private readonly TeacherWorkloadAnalyticsService $workload,
    ) {}

    /**
     * @return list<array{
     *     id: int,
     *     name: string,
     *     specialization: string|null,
     *     groups_count: int,
     *     weekly_hours: float,
     *     monthly_hours: float
     * }>
     */
    public function listTeachersWithMetrics(?Carbon $anchor = null): array
    {
        $anchor ??= Carbon::now();

        $weekSummary = $this->workload->summaryForPeriod(
            TeacherWorkloadAnalyticsService::PERIOD_WEEK,
            $anchor,
        );
        $monthSummary = $this->workload->summaryForPeriod(
            TeacherWorkloadAnalyticsService::PERIOD_MONTH,
            $anchor,
        );

        $weeklyHours = $this->hoursMapFromSummary($weekSummary['teachers']);
        $monthlyHours = $this->hoursMapFromSummary($monthSummary['teachers']);

        $groupsCounts = Group::query()
            ->notArchived()
            ->where('status', Group::STATUS_ACTIVE)
            ->whereNotNull('teacher_id')
            ->selectRaw('teacher_id, COUNT(*) as groups_count')
            ->groupBy('teacher_id')
            ->pluck('groups_count', 'teacher_id');

        return User::role('teacher')
            ->orderBy('name')
            ->get(['id', 'name', 'specialization'])
            ->map(fn (User $teacher): array => [
                'id' => (int) $teacher->id,
                'name' => (string) $teacher->name,
                'specialization' => $teacher->specialization,
                'groups_count' => (int) ($groupsCounts[$teacher->id] ?? 0),
                'weekly_hours' => (float) ($weeklyHours[$teacher->id] ?? 0.0),
                'monthly_hours' => (float) ($monthlyHours[$teacher->id] ?? 0.0),
            ])
            ->values()
            ->all();
    }

    /**
     * @param  list<array{teacher_id: int, hours: float}>  $rows
     * @return array<int, float>
     */
    private function hoursMapFromSummary(array $rows): array
    {
        return Collection::make($rows)
            ->mapWithKeys(fn (array $row): array => [
                (int) $row['teacher_id'] => (float) $row['hours'],
            ])
            ->all();
    }
}
