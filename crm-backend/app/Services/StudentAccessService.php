<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\Request;

class StudentAccessService
{
    public function canUserManageStudent(User $user, User $student): bool
    {
        if (! $student->isStudent()) {
            return false;
        }

        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        if (! $user->hasRole('teacher')) {
            return false;
        }

        return $student->enrolledGroups()
            ->where('teacher_id', $user->id)
            ->exists();
    }

    public function canUserViewStudent(User $user, User $student): bool
    {
        if ($user->id === $student->id && $student->isStudent()) {
            return true;
        }

        return $this->canUserManageStudent($user, $student);
    }

    public function mustResetPassword(User $user): bool
    {
        return $user->isStudent() && $user->is_password_reset_required;
    }

    public function allowsAccessDuringPasswordReset(User $user, Request $request): bool
    {
        if (! $this->mustResetPassword($user)) {
            return true;
        }

        if ($request->is('api/user') && $request->isMethod('GET')) {
            return true;
        }

        if ($request->is('logout') && $request->isMethod('POST')) {
            return true;
        }

        if ($request->is('api/users/*/password') && $request->isMethod('PATCH')) {
            $routeUser = $request->route('user');

            return (int) ($routeUser instanceof User ? $routeUser->id : $routeUser) === $user->id;
        }

        return false;
    }
}
