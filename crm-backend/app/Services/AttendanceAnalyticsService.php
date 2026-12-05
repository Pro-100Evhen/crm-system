<?php

namespace App\Services;

use App\Models\Group;
use Carbon\Carbon;

class AttendanceAnalyticsService
{
    public const PERIOD_MONTH = 'month';

    public const PERIOD_QUARTER = 'quarter';

    public const PERIOD_YEAR = 'year';

    public const PERIOD_CUSTOM = 'custom';

    public function __construct(
        private readonly DashboardAttendanceStatsService $attendanceStats,
        private readonly AttendanceAnalysisService $alertAnalysis,
    ) {}

    public function analyze(
        string $period,
        ?Carbon $anchor = null,
        ?Carbon $customFrom = null,
        ?Carbon $customTo = null,
        array $filters = [],
    ): array {
        $anchor ??= now();
        $normalizedFilters = $this->normalizeFilters($filters);
        ['from' => $from, 'to' => $to] = $this->resolvePeriodBounds($period, $anchor, $customFrom, $customTo);
        ['from' => $prevFrom, 'to' => $prevTo] = $this->resolvePreviousPeriodBounds($period, $from, $to);
        $now = now();

        $counts = $this->attendanceStats->countsForPeriod($from, $to, $now, $normalizedFilters);
        $statusCounts = $this->attendanceStats->statusCountsForPeriod($from, $to, $now, $normalizedFilters);
        $rate = $this->attendanceStats->rateForPeriod($from, $to, $now, $normalizedFilters);
        $previousRate = $this->attendanceStats->rateForPeriod($prevFrom, $prevTo, $now, $normalizedFilters);

        $deduped = $this->alertAnalysis->getDeduplicatedAlerts();
        $scopedAlerts = $this->filterAlertsByScope($deduped, $normalizedFilters, $from, $to, $now);

        return [
            'period' => $period,
            'from' => $from->toIso8601String(),
            'to' => $to->toIso8601String(),
            'filters' => [
                'group_id' => $normalizedFilters['group_id'] ?? null,
                'teacher_id' => $normalizedFilters['teacher_id'] ?? null,
                'course_id' => $normalizedFilters['course_id'] ?? null,
                'scope_active' => $normalizedFilters !== [],
            ],
            'summary' => [
                'rate' => $rate,
                'attended' => $counts['attended'],
                'total' => $counts['total'],
                'present' => $statusCounts['present'],
                'late' => $statusCounts['late'],
                'absent' => $statusCounts['absent'],
                'excused' => $statusCounts['excused'],
                'previous_rate' => $previousRate,
                'change_percent' => $this->computeChangePercent($rate, $previousRate),
                'incomplete_journals' => $this->attendanceStats->countIncompleteJournals($from, $to, $now, $normalizedFilters),
            ],
            'series' => $this->buildSeries($from, $to, $now, $normalizedFilters),
            'alerts' => $scopedAlerts,
            'thresholds' => [
                'consecutive_absent_count' => (int) config('attendance.consecutive_absent_count', 2),
                'consecutive_late_count' => (int) config('attendance.consecutive_late_count', 2),
                'systematic_late_threshold' => (int) config('attendance.systematic_late_threshold', 3),
                'systematic_late_days' => (int) config('attendance.systematic_late_days', 30),
            ],
            'breakdown' => [
                'groups' => $this->buildGroupBreakdown($from, $to, $now, $normalizedFilters),
            ],
        ];
    }

    public function resolvePeriodBounds(
        string $period,
        Carbon $anchor,
        ?Carbon $customFrom = null,
        ?Carbon $customTo = null,
    ): array {
        if ($period === self::PERIOD_CUSTOM) {
            return [
                'from' => $customFrom?->copy()->startOfDay() ?? $anchor->copy()->startOfDay(),
                'to' => $customTo?->copy()->endOfDay() ?? $anchor->copy()->endOfDay(),
            ];
        }

        if ($period === self::PERIOD_QUARTER) {
            $start = $anchor->copy()->startOfQuarter();

            return [
                'from' => $start,
                'to' => $start->copy()->endOfQuarter(),
            ];
        }

        if ($period === self::PERIOD_YEAR) {
            $start = $anchor->copy()->startOfYear();

            return [
                'from' => $start,
                'to' => $start->copy()->endOfYear(),
            ];
        }

        return [
            'from' => $anchor->copy()->startOfMonth(),
            'to' => $anchor->copy()->endOfMonth(),
        ];
    }

    private function normalizeFilters(array $filters): array
    {
        $normalized = [];

        if (! empty($filters['group_id'])) {
            $normalized['group_id'] = (int) $filters['group_id'];
        }

        if (! empty($filters['teacher_id'])) {
            $normalized['teacher_id'] = (int) $filters['teacher_id'];
        }

        if (! empty($filters['course_id'])) {
            $normalized['course_id'] = (int) $filters['course_id'];
        }

        return $normalized;
    }

    private function filterAlertsByScope(
        array $deduped,
        array $filters,
        Carbon $from,
        Carbon $to,
        Carbon $now,
    ): array {
        if ($filters === []) {
            return [
                'consecutive_absent' => $deduped['absent'],
                'late_today' => $deduped['late_today'],
                'consecutive_late' => $deduped['consecutive_late'],
                'systematic_late' => $deduped['systematic_late'],
            ];
        }

        $allowedGroupIds = array_flip(
            $this->attendanceStats->groupIdsWithLessonsInPeriod($from, $to, $now, $filters),
        );

        return [
            'consecutive_absent' => $this->filterAlertList($deduped['absent'], $allowedGroupIds),
            'late_today' => $this->filterAlertList($deduped['late_today'], $allowedGroupIds),
            'consecutive_late' => $this->filterAlertList($deduped['consecutive_late'], $allowedGroupIds),
            'systematic_late' => $this->filterAlertList($deduped['systematic_late'], $allowedGroupIds),
        ];
    }

    private function filterAlertList(array $alerts, array $allowedGroupIds): array
    {
        if ($allowedGroupIds === []) {
            return [];
        }

        return array_values(array_filter(
            $alerts,
            fn (array $alert): bool => isset($allowedGroupIds[(int) $alert['group_id']]),
        ));
    }

    private function resolvePreviousPeriodBounds(string $period, Carbon $from, Carbon $to): array
    {
        if ($period === self::PERIOD_CUSTOM) {
            $days = max(1, $from->copy()->startOfDay()->diffInDays($to->copy()->startOfDay()) + 1);
            $prevTo = $from->copy()->subDay()->endOfDay();
            $prevFrom = $prevTo->copy()->subDays($days - 1)->startOfDay();

            return ['from' => $prevFrom, 'to' => $prevTo];
        }

        if ($period === self::PERIOD_QUARTER) {
            $prevStart = $from->copy()->subQuarter()->startOfQuarter();

            return [
                'from' => $prevStart,
                'to' => $prevStart->copy()->endOfQuarter(),
            ];
        }

        if ($period === self::PERIOD_YEAR) {
            $prevStart = $from->copy()->subYear()->startOfYear();

            return [
                'from' => $prevStart,
                'to' => $prevStart->copy()->endOfYear(),
            ];
        }

        $prevStart = $from->copy()->subMonth()->startOfMonth();

        return [
            'from' => $prevStart,
            'to' => $prevStart->copy()->endOfMonth(),
        ];
    }

    private function computeChangePercent(?int $current, ?int $previous): ?float
    {
        if ($current === null || $previous === null) {
            return null;
        }

        if ($previous === 0) {
            return $current > 0 ? 100.0 : null;
        }

        return round((($current - $previous) / $previous) * 100, 1);
    }

    private function buildSeries(Carbon $from, Carbon $to, Carbon $now, array $filters): array
    {
        $granularity = $this->resolveSeriesGranularity($from, $to);
        $buckets = $this->buildBuckets($from, $to, $granularity);
        $series = [];

        foreach ($buckets as $bucket) {
            $counts = $this->attendanceStats->countsForPeriod($bucket['from'], $bucket['to'], $now, $filters);
            $rate = $counts['total'] === 0
                ? null
                : (int) round(($counts['attended'] / $counts['total']) * 100);

            $series[] = [
                'key' => $bucket['key'],
                'label' => $bucket['label'],
                'rate' => $rate,
                'attended' => $counts['attended'],
                'total' => $counts['total'],
            ];
        }

        return $series;
    }

    private function buildGroupBreakdown(Carbon $from, Carbon $to, Carbon $now, array $filters): array
    {
        $groupIds = $this->attendanceStats->groupIdsWithLessonsInPeriod($from, $to, $now, $filters);

        if ($groupIds === []) {
            return [];
        }

        $groups = Group::query()
            ->whereIn('id', $groupIds)
            ->with('teacher:id,name')
            ->orderBy('name')
            ->get();

        $breakdown = [];

        foreach ($groups as $group) {
            $groupFilters = array_merge($filters, ['group_id' => $group->id]);
            $counts = $this->attendanceStats->countsForPeriod($from, $to, $now, $groupFilters);
            $statusCounts = $this->attendanceStats->statusCountsForPeriod($from, $to, $now, $groupFilters);
            $rate = $counts['total'] === 0
                ? null
                : (int) round(($counts['attended'] / $counts['total']) * 100);

            $breakdown[] = [
                'group_id' => $group->id,
                'group_name' => $group->name,
                'teacher_id' => $group->teacher_id,
                'teacher_name' => $group->teacher?->name,
                'rate' => $rate,
                'present' => $statusCounts['present'],
                'late' => $statusCounts['late'],
                'absent' => $statusCounts['absent'],
                'excused' => $statusCounts['excused'],
                'incomplete_journals' => $this->attendanceStats->countIncompleteJournals($from, $to, $now, $groupFilters),
            ];
        }

        usort($breakdown, fn (array $a, array $b): int => ($a['rate'] ?? 101) <=> ($b['rate'] ?? 101));

        return $breakdown;
    }

    private function resolveSeriesGranularity(Carbon $from, Carbon $to): string
    {
        $days = $from->copy()->startOfDay()->diffInDays($to->copy()->startOfDay()) + 1;

        if ($days <= 31) {
            return 'day';
        }

        if ($days <= 120) {
            return 'week';
        }

        return 'month';
    }

    private function buildBuckets(Carbon $from, Carbon $to, string $granularity): array
    {
        Carbon::setLocale('uk');
        $buckets = [];
        $cursor = $from->copy()->startOfDay();
        $end = $to->copy()->endOfDay();

        while ($cursor->lte($end)) {
            if ($granularity === 'day') {
                $bucketEnd = $cursor->copy()->endOfDay();
                $buckets[] = [
                    'key' => $cursor->format('Y-m-d'),
                    'label' => $cursor->translatedFormat('d M'),
                    'from' => $cursor->copy()->startOfDay(),
                    'to' => $bucketEnd,
                ];
                $cursor->addDay();

                continue;
            }

            if ($granularity === 'week') {
                $bucketStart = $cursor->copy()->startOfWeek(Carbon::MONDAY);
                $bucketEnd = $cursor->copy()->endOfWeek(Carbon::MONDAY);
                if ($bucketEnd->gt($end)) {
                    $bucketEnd = $end->copy();
                }
                $bucketFrom = $bucketStart->lt($from) ? $from->copy()->startOfDay() : $bucketStart;
                $buckets[] = [
                    'key' => $bucketStart->format('Y-m-d'),
                    'label' => $bucketStart->translatedFormat('d M'),
                    'from' => $bucketFrom,
                    'to' => $bucketEnd,
                ];
                $cursor = $bucketEnd->copy()->addDay()->startOfDay();

                continue;
            }

            $bucketStart = $cursor->copy()->startOfMonth();
            $bucketEnd = $cursor->copy()->endOfMonth();
            if ($bucketEnd->gt($end)) {
                $bucketEnd = $end->copy();
            }
            $bucketFrom = $bucketStart->lt($from) ? $from->copy()->startOfDay() : $bucketStart;
            $buckets[] = [
                'key' => $bucketStart->format('Y-m'),
                'label' => $bucketStart->translatedFormat('M y'),
                'from' => $bucketFrom,
                'to' => $bucketEnd,
            ];
            $cursor = $bucketEnd->copy()->addDay()->startOfMonth();
        }

        return $buckets;
    }
}
