<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\Request;

class AccountAccessService
{
    public function mustBlockAccess(User $user): bool
    {
        return ! $user->canAccessSystem();
    }

    public function allowsAccessDuringBlock(User $user, Request $request): bool
    {
        if (! $this->mustBlockAccess($user)) {
            return true;
        }

        if ($request->is('api/user') && $request->isMethod('GET')) {
            return true;
        }

        if ($request->is('logout') && $request->isMethod('POST')) {
            return true;
        }

        return false;
    }

    public function blockMessage(User $user): string
    {
        return $user->loginBlockMessage() ?? 'Доступ заборонено.';
    }
}
