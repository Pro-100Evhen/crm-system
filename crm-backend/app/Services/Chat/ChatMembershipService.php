<?php

namespace App\Services\Chat;

use App\Events\ChatMembersUpdated;
use App\Events\UserChatMembershipChanged;
use App\Http\Resources\ChatResource;
use App\Http\Resources\ChatUserResource;
use App\Models\Chat;
use App\Models\Message;
use App\Models\User;
use App\Services\Concerns\ValidatesChatMembership;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use stdClass;

class ChatMembershipService
{
    use ValidatesChatMembership;

    /**
     * @param  array<int>  $userIds
     */
    public function addParticipants(Chat $chat, User $actor, array $userIds): Chat
    {
        $this->ensureChatOwner($chat, $actor);

        $ids = collect($userIds)
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->filter(fn (int $id) => $id > 0 && $id !== $actor->id)
            ->values();

        if ($ids->isEmpty()) {
            abort(422, 'Оберіть хоча б одного користувача.');
        }

        if (! $chat->is_group) {
            $currentCount = DB::table('chat_user')
                ->where('chat_id', $chat->id)
                ->count();

            $newInserts = 0;

            foreach ($ids as $uid) {
                $exists = DB::table('chat_user')
                    ->where('chat_id', $chat->id)
                    ->where('user_id', $uid)
                    ->exists();

                if (! $exists) {
                    $newInserts++;
                }
            }

            if ($currentCount + $newInserts > 2) {
                abort(422, 'У приватному чаті може бути лише два учасники.');
            }
        }

        $now = Carbon::now();

        $affectedUserIds = [];

        DB::transaction(function () use ($chat, $ids, $now, &$affectedUserIds): void {
            foreach ($ids as $targetId) {
                $row = DB::table('chat_user')
                    ->where('chat_id', $chat->id)
                    ->where('user_id', $targetId)
                    ->first();

                if ($row) {
                    if ($row->left_at === null) {
                        continue;
                    }

                    DB::table('chat_user')
                        ->where('id', $row->id)
                        ->update([
                            'left_at' => null,
                            'unread_count' => 0,
                            'last_read_at' => $now,
                            'visible_since' => $now,
                            'muted_until' => null,
                            'updated_at' => $now,
                        ]);
                    $affectedUserIds[] = (int) $targetId;
                } else {
                    DB::table('chat_user')->insert([
                        'chat_id' => $chat->id,
                        'user_id' => $targetId,
                        'is_owner' => false,
                        'last_read_at' => $now,
                        'unread_count' => 0,
                        'history_cleared_at' => null,
                        'left_at' => null,
                        'visible_since' => $now,
                        'muted_until' => null,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                    $affectedUserIds[] = (int) $targetId;
                }
            }
        });

        $chat->load(['latestMessage.user', 'users' => fn ($q) => $q->wherePivotNull('left_at')]);
        broadcast(new ChatMembersUpdated(
            $chat->id,
            ChatUserResource::collection($chat->users)->resolve(),
        ));

        foreach ($affectedUserIds as $recipientId) {
            $recipient = User::query()->find($recipientId);
            if ($recipient === null) {
                continue;
            }
            $chatForRecipient = $this->reloadChatForUser($chat, $recipient);
            broadcast(new UserChatMembershipChanged(
                $recipientId,
                UserChatMembershipChanged::ACTION_ADDED,
                $chat->id,
                (new ChatResource($chatForRecipient))->resolve(),
            ));
        }

        return $chat;
    }

    public function destroyChatForEveryone(Chat $chat): void
    {
        DB::transaction(function () use ($chat): void {
            Schema::disableForeignKeyConstraints();
            try {
                DB::table('messages')->where('chat_id', $chat->id)->delete();
                DB::table('chat_user')->where('chat_id', $chat->id)->delete();
                $chat->delete();
            } finally {
                Schema::enableForeignKeyConstraints();
            }
        });
    }

    public function clearHistory(Chat $chat, User $user): void
    {
        $this->ensureActiveMember($chat, $user);

        DB::transaction(function () use ($chat, $user) {
            DB::table('chat_user')
                ->where('chat_id', $chat->id)
                ->where('user_id', $user->id)
                ->update([
                    'history_cleared_at' => Carbon::now(),
                    'unread_count' => 0,
                    'last_read_at' => Carbon::now(),
                    'updated_at' => Carbon::now(),
                ]);
        });
    }

    public function leaveChat(Chat $chat, User $user): void
    {
        $this->ensureActiveMember($chat, $user);

        DB::transaction(function () use ($chat, $user) {
            DB::table('chat_user')
                ->where('chat_id', $chat->id)
                ->where('user_id', $user->id)
                ->update([
                    'left_at' => Carbon::now(),
                    'unread_count' => 0,
                    'updated_at' => Carbon::now(),
                ]);

            $activeLeft = DB::table('chat_user')
                ->where('chat_id', $chat->id)
                ->whereNull('left_at')
                ->count();

            if ($activeLeft === 0) {
                Schema::disableForeignKeyConstraints();
                try {
                    DB::table('messages')->where('chat_id', $chat->id)->delete();
                    DB::table('chat_user')->where('chat_id', $chat->id)->delete();
                    $chat->delete();
                } finally {
                    Schema::enableForeignKeyConstraints();
                }
            }
        });
    }

    public function joinChat(Chat $chat, User $user): void
    {
        abort(403, 'Самостійно повернутися неможливо. Попросіть активного учасника додати вас через «Додати учасників».');
    }

    public function markChatAsRead(Chat $chat, User $user): void
    {
        if (! $this->isActiveMember($chat, $user)) {
            return;
        }

        DB::transaction(function () use ($chat, $user) {
            DB::table('chat_user')
                ->where('chat_id', $chat->id)
                ->where('user_id', $user->id)
                ->update([
                    'unread_count' => 0,
                    'last_read_at' => Carbon::now(),
                    'updated_at' => Carbon::now(),
                ]);
        });
    }

    public function rejoinChat(Chat $chat, User $user): Chat
    {
        $pivot = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $user->id)
            ->first();

        if ($pivot === null) {
            abort(403, 'У вас немає доступу до цього чату.');
        }

        if ($pivot->left_at === null) {
            abort(422, 'Ви вже активний учасник чату.');
        }

        $now = Carbon::now();

        DB::table('chat_user')
            ->where('id', $pivot->id)
            ->update([
                'left_at' => null,
                'visible_since' => $now,
                'unread_count' => 0,
                'muted_until' => null,
                'last_read_at' => $now,
                'updated_at' => $now,
            ]);

        return $this->reloadChatForUser($chat, $user);
    }

    public function kickUser(Chat $chat, User $actor, int $targetUserId): Chat
    {
        $this->ensureChatOwner($chat, $actor);

        if ($targetUserId === $actor->id) {
            abort(422, 'Не можна вигнати себе.');
        }

        $targetPivot = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $targetUserId)
            ->first();

        if ($targetPivot === null) {
            abort(422, 'Користувач не в цьому чаті.');
        }

        if ((bool) $targetPivot->is_owner) {
            abort(403, 'Не можна вигнати власника чату.');
        }

        DB::table('chat_user')
            ->where('id', $targetPivot->id)
            ->delete();

        $chat->unsetRelation('users');
        $chat->load(['users' => fn ($q) => $q->wherePivotNull('left_at')]);
        broadcast(new ChatMembersUpdated(
            $chat->id,
            ChatUserResource::collection($chat->users)->resolve(),
        ));

        broadcast(new UserChatMembershipChanged(
            $targetUserId,
            UserChatMembershipChanged::ACTION_REMOVED,
            $chat->id,
            null,
        ));

        return $this->reloadChatForUser($chat, $actor);
    }

    public function muteUser(
        Chat $chat,
        User $actor,
        int $targetUserId,
        ?int $durationMinutes,
        ?string $mutedUntilIso,
    ): Chat {
        $this->ensureChatOwner($chat, $actor);

        if ($targetUserId === $actor->id) {
            abort(422, 'Не можна замутити себе.');
        }

        $targetPivot = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $targetUserId)
            ->first();

        if ($targetPivot === null || $targetPivot->left_at !== null) {
            abort(422, 'Користувач не є активним учасником чату.');
        }

        if ((bool) $targetPivot->is_owner) {
            abort(403, 'Не можна замутити власника чату.');
        }

        if ($durationMinutes !== null && $mutedUntilIso !== null) {
            abort(422, 'Вкажіть або тривалість, або дату закінчення мута.');
        }

        if ($durationMinutes === null && $mutedUntilIso === null) {
            abort(422, 'Вкажіть тривалість мута або дату закінчення.');
        }

        $until = $mutedUntilIso !== null
            ? Carbon::parse($mutedUntilIso)
            : Carbon::now()->addMinutes($durationMinutes);

        if ($until->lte(Carbon::now())) {
            abort(422, 'Час мута має бути у майбутньому.');
        }

        DB::table('chat_user')
            ->where('id', $targetPivot->id)
            ->update([
                'muted_until' => $until,
                'updated_at' => Carbon::now(),
            ]);

        return $this->reloadChatForUser($chat, $actor);
    }

    public function unmuteUser(Chat $chat, User $actor, int $targetUserId): Chat
    {
        $this->ensureChatOwner($chat, $actor);

        $targetPivot = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $targetUserId)
            ->first();

        if ($targetPivot === null) {
            abort(422, 'Користувач не учасник цього чату.');
        }

        DB::table('chat_user')
            ->where('id', $targetPivot->id)
            ->update([
                'muted_until' => null,
                'updated_at' => Carbon::now(),
            ]);

        return $this->reloadChatForUser($chat, $actor);
    }

    public function getMembershipPivotForMessages(Chat $chat, User $user): stdClass
    {
        $pivot = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $user->id)
            ->first();

        if ($pivot === null) {
            abort(403, 'У вас нет доступа к этому чату.');
        }

        return $pivot;
    }

    public function reloadChatForUser(Chat $chat, User $actor): Chat
    {
        $fresh = $actor->chats()
            ->where('chats.id', $chat->id)
            ->withPivot(
                'unread_count',
                'last_read_at',
                'history_cleared_at',
                'left_at',
                'is_owner',
                'muted_until',
                'visible_since',
            )
            ->with(['latestMessage.user', 'visibleUsers'])
            ->first();

        if ($fresh !== null) {
            $fresh->unread_count = (int) ($fresh->pivot->unread_count ?? 0);
            $fresh->is_frozen = false;
        }

        return $fresh ?? $chat->load(['latestMessage.user', 'visibleUsers']);
    }

    public function ensureNotMuted(stdClass $pivot): void
    {
        if ($pivot->muted_until === null || $pivot->muted_until === '') {
            return;
        }

        if (Carbon::parse($pivot->muted_until)->isFuture()) {
            abort(403, 'Ви замучені в цьому чаті');
        }
    }

    public function incrementUnreadForRecipients(Chat $chat, Message $message, int $authorId): void
    {
        $rows = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', '!=', $authorId)
            ->whereNull('left_at')
            ->get();

        foreach ($rows as $row) {
            if ((bool) ($row->is_silent ?? false)) {
                continue;
            }

            if (! $this->messageIsVisibleForParticipant($message->created_at, $row)) {
                continue;
            }

            DB::table('chat_user')
                ->where('id', $row->id)
                ->increment('unread_count');
        }
    }

    private function isActiveMember(Chat $chat, User $user): bool
    {
        return DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $user->id)
            ->whereNull('left_at')
            ->exists();
    }

    private function ensureChatOwner(Chat $chat, User $actor): void
    {
        $pivot = DB::table('chat_user')
            ->where('chat_id', $chat->id)
            ->where('user_id', $actor->id)
            ->whereNull('left_at')
            ->first();

        if ($pivot === null || ! $this->canManageChat($pivot, $actor)) {
            abort(403, 'Цю дію може виконати лише адміністратор чату.');
        }
    }

    private function canManageChat(object $pivot, User $actor): bool
    {
        if ((bool) ($pivot->is_silent ?? false)) {
            return false;
        }

        $role = $pivot->role ?? ((bool) ($pivot->is_owner ?? false) ? 'owner' : 'member');

        if (in_array($role, ['owner', 'admin'], true)) {
            return true;
        }

        return $actor->hasAnyRole(['admin', 'manager']);
    }

    private function messageIsVisibleForParticipant(Carbon $messageCreatedAt, object $row): bool
    {
        $visibleSince = $row->visible_since !== null && $row->visible_since !== ''
            ? Carbon::parse($row->visible_since)
            : Carbon::parse($row->created_at);

        if ($messageCreatedAt->lt($visibleSince)) {
            return false;
        }

        if (! empty($row->history_cleared_at)) {
            if ($messageCreatedAt->lte(Carbon::parse($row->history_cleared_at))) {
                return false;
            }
        }

        if ($row->left_at !== null && $row->left_at !== '') {
            if ($messageCreatedAt->gt(Carbon::parse($row->left_at))) {
                return false;
            }
        }

        return true;
    }
}
