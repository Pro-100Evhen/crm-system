<?php

namespace Tests\Unit;

use App\Services\DashboardService;
use Carbon\Carbon;
use Tests\TestCase;

class DashboardServiceChartDataTest extends TestCase
{
    public function test_chart_data_has_six_unique_months_at_end_of_may(): void
    {
        Carbon::setLocale('uk');
        Carbon::setTestNow('2026-05-31 12:00:00');

        $chartData = app(DashboardService::class)->getStats()['chartData'];

        $this->assertCount(6, $chartData);

        $monthKeys = array_column($chartData, 'month');
        $this->assertSame(
            ['2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05'],
            $monthKeys,
        );

        $names = array_column($chartData, 'name');
        $this->assertCount(6, array_unique($names));

        Carbon::setTestNow();
    }
}
