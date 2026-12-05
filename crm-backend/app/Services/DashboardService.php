<?php

namespace App\Services;

use App\Models\AttendanceRecord;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Support\Carbon;

class DashboardService
{
    public function __construct(
        private readonly DashboardAttendanceStatsService $attendanceStats,
        private readonly LessonSettlementCalculator $settlement,
        private readonly DashboardTopTeachersService $topTeachers,
    ) {}

    public function getStats(): array
    {
        Carbon::setLocale('uk');

        $now = Carbon::now();
        $startOfMonth = $now->copy()->startOfMonth();
        $endOfMonth = $now->copy()->endOfMonth();
        $startOfLastMonth = $now->copy()->subMonth()->startOfMonth();
        $endOfLastMonth = $now->copy()->subMonth()->endOfMonth();

        $totalStudents = User::students()->count();
        $studentsWithActiveStatus = User::students()->where('status', 'active')->count();
        $activeGroups = Group::query()->notArchived()->where('status', 'active')->count();

        $since30Days = $now->copy()->subDays(30);
        $activeStudents = User::students()->where(function ($query) use ($since30Days) {
            $query->whereHas('attendanceRecords', function ($q) use ($since30Days) {
                $q->whereIn('status', [
                    AttendanceRecord::STATUS_PRESENT,
                    AttendanceRecord::STATUS_LATE,
                ])->whereHas('lesson', function ($lq) use ($since30Days) {
                    $lq->where('start_time', '>=', $since30Days)
                        ->where('start_time', '<', now())
                        ->where('status', '!=', Lesson::STATUS_CANCELLED)
                        ->where('is_closed', false);
                });
            })->orWhereHas('payments', function ($q) use ($since30Days) {
                $q->where('paid_at', '>=', $since30Days);
            });
        })->count();

        $newStudentsThisMonth = User::students()->whereBetween('created_at', [$startOfMonth, $endOfMonth])->count();
        $newStudentsLastMonth = User::students()->whereBetween('created_at', [$startOfLastMonth, $endOfLastMonth])->count();
        $studentTrendUp = $newStudentsThisMonth >= $newStudentsLastMonth;

        $monthlyFinance = $this->financeTotals($startOfMonth, $endOfMonth);
        $lastMonthFinance = $this->financeTotals($startOfLastMonth, $endOfLastMonth);
        $financeTrend = $this->percentChange($monthlyFinance['profit'], $lastMonthFinance['profit']);

        $attendanceRate = $this->attendanceStats->rateForPeriod($startOfMonth, $endOfMonth, $now);

        $topTeachers = $this->topTeachers->listTeachersWithMetrics($now);

        $financeLabel = $this->settlement->isSimulatedMode() ? 'Прибуток (міс.)' : 'Дохід (міс.)';

        return [
            'main_stats' => [
                [
                    'label' => 'Студенти',
                    'value' => (int) $totalStudents,
                    'trend' => "+{$newStudentsThisMonth} за місяць",
                    'trendUp' => $studentTrendUp,
                    'icon' => 'users',
                ],
                [
                    'label' => $financeLabel,
                    'value' => number_format($monthlyFinance['profit'], 0, '.', ' ').' ₴',
                    'trend' => round($financeTrend, 1).'%',
                    'trendUp' => $financeTrend >= 0,
                    'icon' => 'currency-dollar',
                ],
                [
                    'label' => 'Відвідуваність',
                    'value' => $attendanceRate !== null ? $attendanceRate.'%' : '—',
                    'trend' => 'Середня за місяць',
                    'trendUp' => $attendanceRate !== null && $attendanceRate > 75,
                    'icon' => 'calendar',
                ],
                [
                    'label' => 'Активні групи',
                    'value' => (int) $activeGroups,
                    'trend' => 'У процесі навчання',
                    'trendUp' => true,
                    'icon' => 'academic-cap',
                ],
            ],
            'teacher_stats' => [
                'total_students' => $totalStudents,
                'active_students' => $activeStudents,
                'new_students_this_month' => $newStudentsThisMonth,
                'active_groups' => $activeGroups,
                'total_income' => $monthlyFinance['revenue'],
                'total_expenses' => $monthlyFinance['expenses'],
                'total_profit' => $monthlyFinance['profit'],
                'income_trend' => round($financeTrend, 1),
                'profit_trend' => round($financeTrend, 1),
                'finance_mode' => $this->settlement->isSimulatedMode() ? 'simulated' : 'payments',
                'attendance_rate' => $attendanceRate,
            ],
            'chartData' => $this->getChartData(),
            'top_teachers' => $topTeachers,
            'recent_activity' => [
                'new_students' => $newStudentsThisMonth,
                'active_now' => $studentsWithActiveStatus,
            ],
        ];
    }

    /**
     * @return array{revenue: int, expenses: int, profit: int}
     */
    private function financeTotals(Carbon $from, Carbon $to): array
    {
        return $this->settlement->financeTotalsForRange($from, $to);
    }

    private function percentChange(int $current, int $previous): float
    {
        if ($previous > 0) {
            return (($current - $previous) / $previous) * 100;
        }

        return $current > 0 ? 100.0 : 0.0;
    }

    private function getChartData(): array
    {
        $data = [];
        $anchor = Carbon::now()->startOfMonth();
        $now = Carbon::now();
        $months = [];

        for ($i = 5; $i >= 0; $i--) {
            $month = $anchor->copy()->subMonths($i);
            $months[] = [
                'name' => $month->translatedFormat('M y'),
                'key' => $month->format('Y-m'),
                'start' => $month->copy()->startOfMonth(),
                'end' => $month->copy()->endOfMonth(),
            ];
        }

        $lessonsInRange = $this->settlement->isSimulatedMode()
            ? $this->settlement->completedLessons($months[0]['start'], $months[count($months) - 1]['end'])
            : null;

        foreach ($months as $monthRow) {
            $finance = $lessonsInRange !== null
                ? $this->settlement->totalsFromLessons(
                    $this->settlement->filterLessonsInRange(
                        $lessonsInRange,
                        $monthRow['start'],
                        $monthRow['end'],
                    ),
                )
                : $this->financeTotals($monthRow['start'], $monthRow['end']);

            $studentsCount = User::students()->where('created_at', '<=', $monthRow['end'])->count();
            $groupsCount = Group::where('created_at', '<=', $monthRow['end'])->count();
            $attendance = $this->attendanceStats->rateForPeriod($monthRow['start'], $monthRow['end'], $now);

            $data[] = [
                'name' => $monthRow['name'],
                'month' => $monthRow['key'],
                'income' => $finance['profit'],
                'revenue' => $finance['profit'],
                'expenses' => $finance['expenses'],
                'gross_revenue' => $finance['revenue'],
                'students' => (int) $studentsCount,
                'groups' => (int) $groupsCount,
                'attendance' => $attendance,
            ];
        }

        return $data;
    }
}
