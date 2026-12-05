<?php

namespace App\Support;

use App\Models\User;

final class StudentAdminDisplayName
{
    public static function format(User $student, ?User $manager = null): string
    {
        $manager ??= $student->relationLoaded('referralManager')
            ? $student->referralManager
            : null;

        if (! $manager instanceof User) {
            return $student->name;
        }

        $abbreviation = ManagerNameAbbreviation::fromName($manager->name);

        if ($abbreviation === '') {
            return $student->name;
        }

        return "[{$abbreviation}] {$student->name}";
    }
}
