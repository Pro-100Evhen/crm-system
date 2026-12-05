<?php

namespace App\Services;

use App\Models\Lesson;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;

class AttendanceAlertScheduleService
{
    public function shouldRunNow(?Carbon $now = null): bool
    {
        $now ??= Carbon::now();

        if ($this->wasSentForDate($now)) {
            return false;
        }

        $lastLessonEnd = Lesson::query()
            ->whereDate('start_time', $now->toDateString())
            ->max('end_time');

        if ($lastLessonEnd === null) {
            return false;
        }

        $runAt = Carbon::parse($lastLessonEnd)
            ->addMinutes((int) config('attendance.delay_after_last_lesson_minutes', 30));

        return $now->greaterThanOrEqualTo($runAt);
    }

    public function wasSentForDate(Carbon $date): bool
    {
        return Cache::has($this->cacheKey($date));
    }

    public function markSentForDate(?Carbon $date = null): void
    {
        $date ??= Carbon::now();
        Cache::put($this->cacheKey($date), true, $date->copy()->endOfDay());
    }

    public function clearSentForDate(?Carbon $date = null): void
    {
        $date ??= Carbon::now();
        Cache::forget($this->cacheKey($date));
    }

    /**
     * Для dry-run / діагностики.
     *
     * @return array{date: string, last_lesson_end: ?string, run_at: ?string, already_sent: bool, should_run: bool}
     */
    public function debugState(?Carbon $now = null): array
    {
        $now ??= Carbon::now();
        $lastLessonEnd = Lesson::query()
            ->whereDate('start_time', $now->toDateString())
            ->max('end_time');

        $runAt = $lastLessonEnd !== null
            ? Carbon::parse($lastLessonEnd)->addMinutes((int) config('attendance.delay_after_last_lesson_minutes', 30))
            : null;

        return [
            'date' => $now->toDateString(),
            'last_lesson_end' => $lastLessonEnd,
            'run_at' => $runAt?->toIso8601String(),
            'already_sent' => $this->wasSentForDate($now),
            'should_run' => $this->shouldRunNow($now),
        ];
    }

    private function cacheKey(Carbon $date): string
    {
        return config('attendance.schedule_cache_key_prefix', 'attendance_alerts_sent').':'.$date->toDateString();
    }
}
