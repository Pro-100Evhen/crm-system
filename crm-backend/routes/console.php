<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('lessons:dispatch-reminders-if-due')
    ->everyMinute()
    ->name('lessons-dispatch-reminders-if-due')
    ->withoutOverlapping();

Schedule::command('attendance:dispatch-if-due')
    ->everyMinute()
    ->name('attendance-dispatch-if-due')
    ->withoutOverlapping()
    ->before(function (): void {
        Log::debug('attendance:dispatch-if-due tick', [
            'scheduled_at' => now()->toIso8601String(),
        ]);
    })
    ->onSuccess(function (): void {
        Log::info('attendance:dispatch-if-due finished', [
            'finished_at' => now()->toIso8601String(),
        ]);
    })
    ->onFailure(function (): void {
        Log::error('attendance:dispatch-if-due failed', [
            'failed_at' => now()->toIso8601String(),
        ]);
    });
