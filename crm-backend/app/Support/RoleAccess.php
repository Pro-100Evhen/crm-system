<?php

namespace App\Support;

use App\Models\User;

final class RoleAccess
{
    public static function isAdmin(User $user): bool
    {
        return $user->hasRole('admin');
    }

    public static function isManager(User $user): bool
    {
        return $user->hasRole('manager');
    }

    public static function canUseAdminPanel(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager']);
    }

    public static function canManageGroupRoster(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager']);
    }

    public static function canManageClients(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager', 'teacher']);
    }

    public static function canManageSubscriptions(User $user): bool
    {
        return self::isAdmin($user);
    }

    public static function canViewAccounting(User $user): bool
    {
        return self::isAdmin($user);
    }

    public static function canAccessAdminNotes(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager']);
    }

    public static function canViewSchedule(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'manager', 'teacher', 'student']);
    }

    public static function canManageSchedule(User $user): bool
    {
        return self::isAdmin($user);
    }

    public static function shouldHideFinance(User $user): bool
    {
        return self::isManager($user) && ! self::isAdmin($user);
    }
}
