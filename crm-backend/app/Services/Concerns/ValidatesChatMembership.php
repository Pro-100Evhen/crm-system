<?php

namespace App\Services\Concerns;

use App\Models\Chat;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use stdClass;

trait ValidatesChatMembership
{
    protected function ensureMember(Chat $chat, User $user): void
    {
        if (! $chat->users()->where('users.id', $user->id)->exists()) {
            abort(403, 'У вас нет доступа к этому чату.');
        }
    }

    protected function ensureActiveMember(Chat $chat, User $user): stdClass
    {
        $this->ensureMember($chat, $user);

        $pivot = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $user->id)
            ->first();

        if ($pivot === null) {
            abort(403, 'У вас нет доступа к этому чату.');
        }

        if ($pivot->left_at !== null) {
            abort(403, 'Вы покинули этот чат. Вернитесь в чат, чтобы продолжить общение.');
        }

        if ($this->isSilentObserverPivot($pivot)) {
            abort(403, 'Спостерігачі не можуть виконувати цю дію.');
        }

        return $pivot;
    }

    protected function isSilentObserverPivot(object $pivot): bool
    {
        $role = $pivot->role ?? 'member';

        return (bool) ($pivot->is_silent ?? false) || $role === 'observer';
    }

    protected function ensureActiveMemberIncludingObserver(Chat $chat, User $user): stdClass
    {
        $this->ensureMember($chat, $user);

        $pivot = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $user->id)
            ->first();

        if ($pivot === null) {
            abort(403, 'У вас нет доступа к этому чату.');
        }

        if ($pivot->left_at !== null) {
            abort(403, 'Вы покинули этот чат. Вернитесь в чат, чтобы продолжить общение.');
        }

        return $pivot;
    }

    protected function ensureMessageInChat(Chat $chat, \App\Models\Message $message): void
    {
        if ($message->chat_id !== $chat->id) {
            abort(404, 'Сообщение не найдено в этом чате.');
        }
    }
}
