<?php

namespace App\Services\Chat;

use App\Models\Chat;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class ChatCreationService
{
    /**
     * @return array{0: Chat, 1: bool} Chat instance and whether it was newly created
     */
    public function createChat(User $creator, array $userIds, ?string $title = null): array
    {
        $participantIds = collect($userIds)
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();

        if (! $participantIds->contains($creator->id)) {
            $participantIds->push($creator->id);
        }

        $participantIds = $participantIds->sort()->values();

        if ($participantIds->count() === 2) {
            $otherId = $participantIds->first(fn (int $id) => $id !== $creator->id);

            if ($otherId !== null) {
                $existingRow = $this->findPrivateChatByPair($creator->id, $otherId);
                if ($existingRow !== null) {
                    $creatorPivot = DB::table('chat_user')
                        ->where('chat_id', $existingRow->id)
                        ->where('user_id', $creator->id)
                        ->first();
                    $otherPivot = DB::table('chat_user')
                        ->where('chat_id', $existingRow->id)
                        ->where('user_id', $otherId)
                        ->first();

                    if ($creatorPivot !== null && $creatorPivot->left_at !== null) {
                        abort(422, 'Ви покинули цей чат. Відкрийте його в «Покинуті бесіди» та натисніть «Повернутися до бесіди».');
                    }

                    if ($otherPivot !== null && $otherPivot->left_at === null) {
                        return [$existingRow->load(['latestMessage.user', 'users']), false];
                    }

                    if ($otherPivot !== null && $otherPivot->left_at !== null) {
                        return [$existingRow->load(['latestMessage.user', 'users']), false];
                    }

                    if ($otherPivot === null && $creatorPivot !== null && $creatorPivot->left_at === null) {
                        return [$existingRow->load(['latestMessage.user', 'users']), false];
                    }

                    abort(422, 'Не вдалося відкрити приватний чат.');
                }
            }

            return [$this->createPrivateChat($creator, $participantIds), true];
        }

        return [$this->createGroupChat($creator, $participantIds, $title), true];
    }

    private function findPrivateChatByPair(int $userIdA, int $userIdB): ?Chat
    {
        return Chat::query()
            ->where('is_group', false)
            ->where(function ($q) use ($userIdA, $userIdB): void {
                $q->where(function ($q2) use ($userIdA, $userIdB): void {
                    $q2->whereHas('users', fn ($u) => $u->where('users.id', $userIdA))
                        ->whereHas('users', fn ($u) => $u->where('users.id', $userIdB));
                })->orWhere(function ($q2) use ($userIdA, $userIdB): void {
                    $q2->whereHas('users', fn ($u) => $u->where('users.id', $userIdA))
                        ->whereHas('messages', fn ($m) => $m->where('user_id', $userIdB));
                })->orWhere(function ($q2) use ($userIdA, $userIdB): void {
                    $q2->whereHas('users', fn ($u) => $u->where('users.id', $userIdB))
                        ->whereHas('messages', fn ($m) => $m->where('user_id', $userIdA));
                });
            })
            ->whereDoesntHave('users', fn ($u) => $u->whereNotIn('users.id', [$userIdA, $userIdB]))
            ->with(['latestMessage.user', 'users'])
            ->first();
    }

    private function createPrivateChat(User $creator, Collection $participantIds): Chat
    {
        $chat = Chat::create([
            'title' => null,
            'is_group' => false,
            'created_by' => $creator->id,
        ]);

        $this->attachParticipants($chat, $participantIds, $creator->id);

        return $chat->load(['latestMessage.user', 'users' => fn ($q) => $q->wherePivotNull('left_at')]);
    }

    private function createGroupChat(User $creator, Collection $participantIds, ?string $title): Chat
    {
        $chat = Chat::create([
            'title' => $title,
            'is_group' => true,
            'created_by' => $creator->id,
        ]);

        $this->attachParticipants($chat, $participantIds, $creator->id);

        return $chat->load(['latestMessage.user', 'users' => fn ($q) => $q->wherePivotNull('left_at')]);
    }

    private function attachParticipants(Chat $chat, Collection $participantIds, int $ownerUserId): void
    {
        $now = Carbon::now();

        $sync = $participantIds->mapWithKeys(fn (int $id) => [
            $id => [
                'last_read_at' => $now,
                'unread_count' => 0,
                'is_owner' => $id === $ownerUserId,
                'left_at' => null,
                'visible_since' => $now,
                'muted_until' => null,
            ],
        ])->all();

        $chat->users()->sync($sync);
    }
}
