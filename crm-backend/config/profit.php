<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Режим розрахунку доходу
    |--------------------------------------------------------------------------
    |
    | simulated — дохід і ЗП з завершених занять (для розробки без платіжки).
    | payments  — лише фактичні записи в таблиці payments.
    |
    */
    'revenue_mode' => env('PROFIT_REVENUE_MODE', 'simulated'),

    /*
    |--------------------------------------------------------------------------
    | Параметри симуляції
    |--------------------------------------------------------------------------
    */
    'default_monthly_tuition' => (int) env('PROFIT_DEFAULT_MONTHLY_TUITION', 8000),

    'lessons_per_month' => max(1, (int) env('PROFIT_LESSONS_PER_MONTH', 8)),

    'default_teacher_rate_per_lesson' => (int) env('PROFIT_DEFAULT_TEACHER_RATE', 500),

];
