<?php

namespace App\Policies;

use App\Models\Chat;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class ChatPolicy
{
    /**
     * Видалити чат для всіх може лише активний учасник з is_owner.
     */
    public function destroyGroup(User $user, Chat $chat): bool
    {
        $pivot = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $user->id)
            ->whereNull('left_at')
            ->first();

        return $pivot !== null && (bool) $pivot->is_owner;
    }
}
