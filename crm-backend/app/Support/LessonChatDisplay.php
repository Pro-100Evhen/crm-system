<?php

namespace App\Support;

use Illuminate\Support\Carbon;

final class LessonChatDisplay
{
    public static function timezone(): string
    {
        return (string) config('app.display_timezone', 'Europe/Kyiv');
    }

    public static function formatTimeRange(Carbon $start, Carbon $end): string
    {
        $tz = self::timezone();

        return $start->timezone($tz)->format('d.m.Y H:i')
            .' – '
            .$end->timezone($tz)->format('H:i');
    }

    public static function formatDateTime(Carbon $moment): string
    {
        return $moment->timezone(self::timezone())->format('d.m.Y H:i');
    }
}
