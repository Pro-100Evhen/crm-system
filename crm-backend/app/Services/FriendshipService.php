<?php

namespace App\Services;

use App\Models\Friendship;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;

class FriendshipService
{
    public function sendRequest(User $from, int $friendId): Friendship
    {
        if ($from->id === $friendId) {
            abort(422, 'Нельзя добавить себя в друзья.');
        }

        if ($this->hasExistingRelation($from->id, $friendId)) {
            abort(422, 'Заявка в друзья уже существует или вы уже друзья.');
        }

        return Friendship::create([
            'user_id' => $from->id,
            'friend_id' => $friendId,
            'status' => Friendship::STATUS_PENDING,
        ]);
    }

    public function acceptRequest(User $user, int $requesterId): Friendship
    {
        $friendship = Friendship::query()
            ->where('user_id', $requesterId)
            ->where('friend_id', $user->id)
            ->where('status', Friendship::STATUS_PENDING)
            ->first();

        if (! $friendship) {
            abort(404, 'Заявка в друзья не найдена.');
        }

        $friendship->update(['status' => Friendship::STATUS_ACCEPTED]);

        return $friendship->fresh(['user', 'friend']);
    }

    public function listFriends(User $user, ?string $search = null): Collection
    {
        $friendships = Friendship::query()
            ->where('status', Friendship::STATUS_ACCEPTED)
            ->where(function ($query) use ($user) {
                $query->where('user_id', $user->id)
                    ->orWhere('friend_id', $user->id);
            })
            ->get();

        $friendIds = $friendships->map(function (Friendship $friendship) use ($user) {
            return $friendship->user_id === $user->id
                ? $friendship->friend_id
                : $friendship->user_id;
        })->unique()->values();

        $query = User::query()->whereIn('id', $friendIds);

        if ($search !== null && $search !== '') {
            $term = '%'.addcslashes($search, '%_').'%';
            $query->where(function ($q) use ($term) {
                $q->where('name', 'like', $term)
                    ->orWhere('email', 'like', $term);
            });
        }

        return $query->orderBy('name')->get();
    }

    public function listPendingIncoming(User $user): Collection
    {
        return Friendship::query()
            ->where('friend_id', $user->id)
            ->where('status', Friendship::STATUS_PENDING)
            ->with('user:id,name,email')
            ->latest()
            ->get();
    }

    public function discoverUsers(User $user, ?string $search = null): Collection
    {
        $excludeIds = Friendship::query()
            ->where(function ($query) use ($user) {
                $query->where('user_id', $user->id)
                    ->orWhere('friend_id', $user->id);
            })
            ->get()
            ->flatMap(fn (Friendship $f) => [$f->user_id, $f->friend_id])
            ->push($user->id)
            ->unique()
            ->values()
            ->all();

        $query = User::query()
            ->whereNotIn('id', $excludeIds);

        if ($search !== null && $search !== '') {
            $term = '%'.addcslashes($search, '%_').'%';
            $query->where(function ($q) use ($term) {
                $q->where('name', 'like', $term)
                    ->orWhere('email', 'like', $term);
            });
        }

        return $query->orderBy('name')->limit(30)->get();
    }

    private function hasExistingRelation(int $userId, int $friendId): bool
    {
        return Friendship::query()
            ->whereIn('status', [Friendship::STATUS_PENDING, Friendship::STATUS_ACCEPTED])
            ->where(function ($query) use ($userId, $friendId) {
                $query->where(function ($q) use ($userId, $friendId) {
                    $q->where('user_id', $userId)->where('friend_id', $friendId);
                })->orWhere(function ($q) use ($userId, $friendId) {
                    $q->where('user_id', $friendId)->where('friend_id', $userId);
                });
            })
            ->exists();
    }
}
