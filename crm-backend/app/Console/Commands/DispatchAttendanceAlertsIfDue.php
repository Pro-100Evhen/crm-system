<?php

namespace App\Console\Commands;

use App\Services\AttendanceAlertScheduleService;
use Illuminate\Console\Command;

class DispatchAttendanceAlertsIfDue extends Command
{
    protected $signature = 'attendance:dispatch-if-due';

    protected $description = 'Запустити attendance:send-alerts, якщо минуло 30 хв після останнього уроку дня';

    public function handle(AttendanceAlertScheduleService $schedule): int
    {
        if (! $schedule->shouldRunNow()) {
            return self::SUCCESS;
        }

        $this->info('Час розсилки attendance — запуск attendance:send-alerts…');

        return $this->call('attendance:send-alerts');
    }
}
