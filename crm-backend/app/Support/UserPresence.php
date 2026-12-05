<?php

namespace App\Support;

use App\Models\User;

class UserPresence
{
    public static function viewerCanSee(?User $viewer): bool
    {
        if ($viewer === null) {
            return false;
        }

        if ($viewer->hasRole('student') && ! $viewer->hasAnyRole(['admin', 'teacher', 'manager'])) {
            return false;
        }

        return $viewer->hasAnyRole(['admin', 'teacher', 'manager']);
    }

    /**
     * @return array<string, mixed>
     */
    public static function payloadFor(User $subject, ?User $viewer): array
    {
        if ($viewer !== null && $viewer->id === $subject->id) {
            return [
                'presence_status' => $subject->presence_status ?? User::PRESENCE_AVAILABLE,
                'presence_note' => $subject->presence_note,
            ];
        }

        if (! self::viewerCanSee($viewer)) {
            return [];
        }

        return [
            'presence_status' => $subject->presence_status ?? User::PRESENCE_AVAILABLE,
            'presence_note' => $subject->presence_note,
        ];
    }
}
