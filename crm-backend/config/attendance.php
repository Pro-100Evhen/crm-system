<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Затримка після останнього уроку дня
    |--------------------------------------------------------------------------
    */
    'delay_after_last_lesson_minutes' => (int) env('ATTENDANCE_ALERT_DELAY_MINUTES', 30),

    /*
    |--------------------------------------------------------------------------
    | Режими сповіщень про запізнення (через кому в .env)
    | today — сьогоднішнє заняття
    | consecutive — N запізнень поспіль (див. consecutive_late_count)
    | systematic — N запізнень за період (див. systematic_late_*)
    |--------------------------------------------------------------------------
    */
    'late_modes' => array_values(array_filter(array_map(
        trim(...),
        explode(',', (string) env('ATTENDANCE_LATE_MODES', 'today,consecutive,systematic')),
    ))),

    'consecutive_absent_count' => (int) env('ATTENDANCE_CONSECUTIVE_ABSENT_COUNT', 2),

    'consecutive_late_count' => (int) env('ATTENDANCE_CONSECUTIVE_LATE_COUNT', 2),

    'systematic_late_threshold' => (int) env('ATTENDANCE_SYSTEMATIC_LATE_THRESHOLD', 3),

    'systematic_late_days' => (int) env('ATTENDANCE_SYSTEMATIC_LATE_DAYS', 30),

    'schedule_cache_key_prefix' => 'attendance_alerts_sent',

];
