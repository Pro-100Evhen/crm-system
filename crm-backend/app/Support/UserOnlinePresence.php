<?php

namespace App\Support;

use Carbon\CarbonInterface;

class UserOnlinePresence
{
    public const ONLINE_THRESHOLD_MINUTES = 5;

    public static function isOnline(?CarbonInterface $lastSeenAt): bool
    {
        if ($lastSeenAt === null) {
            return false;
        }

        return $lastSeenAt->greaterThanOrEqualTo(now()->subMinutes(self::ONLINE_THRESHOLD_MINUTES));
    }
}
