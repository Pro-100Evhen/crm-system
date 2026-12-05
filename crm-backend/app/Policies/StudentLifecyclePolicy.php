<?php

namespace App\Policies;

use App\Models\User;
use App\Services\StudentAccessService;

class StudentLifecyclePolicy
{
    public function update(User $user, User $student): bool
    {
        $accessService = app(StudentAccessService::class);

        return $user->hasAnyRole(['admin', 'manager'])
            && $accessService->canUserManageStudent($user, $student);
    }
}
