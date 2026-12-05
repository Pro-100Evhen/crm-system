<?php

namespace App\Services;

use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Support\Carbon;

class ProfitAnalyticsService
{
    public const PERIOD_MONTH = 'month';

    public const PERIOD_QUARTER = 'quarter';

    public const PERIOD_YEAR = 'year';

    public const PERIOD_CUSTOM = 'custom';

    public function __construct(
        private readonly LessonSettlementCalculator $settlement,
    ) {}

    /**
     * @return array{
     *     period: string,
     *     from: string,
     *     to: string,
     *     mode: string,
     *     summary: array{
     *         revenue: int,
     *         expenses: int,
     *         profit: int,
     *         previous_revenue: int,
     *         previous_expenses: int,
     *         previous_profit: int,
     *         change_percent: float|null,
     *         profit_change_percent: float|null
     *     },
     *     series: list<array{key: string, label: string, revenue: int, expenses: int, profit: int}>,
     *     breakdown: array{groups: list<mixed>}
     * }
     */
    public function analyze(
        string $period,
        ?Carbon $anchor = null,
        ?Carbon $customFrom = null,
        ?Carbon $customTo = null,
    ): array {
        $anchor ??= now();
        ['from' => $from, 'to' => $to] = $this->resolvePeriodBounds($period, $anchor, $customFrom, $customTo);
        ['from' => $prevFrom, 'to' => $prevTo] = $this->resolvePreviousPeriodBounds($period, $from, $to);

        if ($this->settlement->isSimulatedMode()) {
            $lessons = $this->settlement->completedLessons($from, $to);
            $prevLessons = $this->settlement->completedLessons($prevFrom, $prevTo);
            $current = $this->settlement->totalsFromLessons($lessons);
            $previous = $this->settlement->totalsFromLessons($prevLessons);

            return [
                'period' => $period,
                'from' => $from->toIso8601String(),
                'to' => $to->toIso8601String(),
                'mode' => 'simulated',
                'summary' => $this->buildSummary($current, $previous),
                'series' => $this->buildSeriesFromLessons($from, $to, $lessons),
                'breakdown' => [
                    'groups' => $this->settlement->groupBreakdown($lessons, $from, $to),
                ],
            ];
        }

        $current = $this->settlement->financeTotalsForRange($from, $to);
        $previous = $this->settlement->financeTotalsForRange($prevFrom, $prevTo);

        return [
            'period' => $period,
            'from' => $from->toIso8601String(),
            'to' => $to->toIso8601String(),
            'mode' => 'payments',
            'summary' => $this->buildSummary($current, $previous),
            'series' => $this->buildSeriesFromPayments($from, $to),
            'breakdown' => [
                'groups' => [],
            ],
        ];
    }

    /**
     * @return array{from: Carbon, to: Carbon}
     */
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

    /**
     * @param  array{revenue: int, expenses: int, profit: int}  $current
     * @param  array{revenue: int, expenses: int, profit: int}  $previous
     * @return array{
     *     revenue: int,
     *     expenses: int,
     *     profit: int,
     *     previous_revenue: int,
     *     previous_expenses: int,
     *     previous_profit: int,
     *     change_percent: float|null,
     *     profit_change_percent: float|null
     * }
     */
    private function buildSummary(array $current, array $previous): array
    {
        return [
            'revenue' => $current['revenue'],
            'expenses' => $current['expenses'],
            'profit' => $current['profit'],
            'previous_revenue' => $previous['revenue'],
            'previous_expenses' => $previous['expenses'],
            'previous_profit' => $previous['profit'],
            'change_percent' => $this->computeChangePercent($current['revenue'], $previous['revenue']),
            'profit_change_percent' => $this->computeChangePercent($current['profit'], $previous['profit']),
        ];
    }

    /**
     * @return array{revenue: int, expenses: int, profit: int}
     */
    /**
     * @return array{from: Carbon, to: Carbon}
     */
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

    private function computeChangePercent(int $current, int $previous): ?float
    {
        if ($previous === 0) {
            return $current > 0 ? 100.0 : null;
        }

        return round((($current - $previous) / $previous) * 100, 1);
    }

    /**
     * @return list<array{key: string, label: string, revenue: int, expenses: int, profit: int}>
     */
    private function buildSeriesFromLessons(
        Carbon $from,
        Carbon $to,
        EloquentCollection $lessons,
    ): array {
        $granularity = $this->resolveSeriesGranularity($from, $to);
        $buckets = $this->buildBuckets($from, $to, $granularity);
        $series = [];

        foreach ($buckets as $bucket) {
            $bucketLessons = $this->settlement->filterLessonsInRange(
                $lessons,
                $bucket['from'],
                $bucket['to'],
            );
            $totals = $this->settlement->totalsFromLessons($bucketLessons);
            $series[] = [
                'key' => $bucket['key'],
                'label' => $bucket['label'],
                'revenue' => $totals['revenue'],
                'expenses' => $totals['expenses'],
                'profit' => $totals['profit'],
            ];
        }

        return $series;
    }

    /**
     * @return list<array{key: string, label: string, revenue: int, expenses: int, profit: int}>
     */
    private function buildSeriesFromPayments(Carbon $from, Carbon $to): array
    {
        $granularity = $this->resolveSeriesGranularity($from, $to);
        $buckets = $this->buildBuckets($from, $to, $granularity);
        $series = [];

        foreach ($buckets as $bucket) {
            $totals = $this->settlement->financeTotalsForRange($bucket['from'], $bucket['to']);
            $series[] = [
                'key' => $bucket['key'],
                'label' => $bucket['label'],
                'revenue' => $totals['revenue'],
                'expenses' => $totals['expenses'],
                'profit' => $totals['profit'],
            ];
        }

        return $series;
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

    /**
     * @return list<array{key: string, label: string, from: Carbon, to: Carbon}>
     */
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
