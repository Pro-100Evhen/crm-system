<?php

namespace App\Services;

use App\Http\Resources\TeamDirectoryUserResource;
use App\Models\User;
use App\Support\UserOnlinePresence;
use Illuminate\Support\Collection;

class TeamDirectoryService
{
    private const STAFF_ROLES = ['admin', 'teacher', 'manager'];

    /**
     * @return array{summary: array<string, mixed>, users: array<int, array<string, mixed>>}
     */
    public function list(
        ?string $search = null,
        ?string $role = null,
        ?string $presence = null,
        ?string $online = null,
    ): array {
        $query = User::query()
            ->whereIn('status', [User::STATUS_ACTIVE, User::STATUS_TRIAL])
            ->whereHas('roles', fn ($q) => $q->whereIn('name', self::STAFF_ROLES))
            ->with('roles')
            ->withCount([
                'taughtGroups as active_groups_count' => fn ($q) => $q->notArchived(),
            ])
            ->orderByDesc('last_seen_at')
            ->orderBy('name');

        if ($search !== null && $search !== '') {
            $term = '%'.addcslashes($search, '%_\\').'%';
            $query->where(function ($q) use ($term) {
                $q->where('name', 'like', $term)
                    ->orWhere('email', 'like', $term)
                    ->orWhere('phone', 'like', $term);
            });
        }

        if ($role !== null && $role !== '') {
            $query->whereHas('roles', fn ($q) => $q->where('name', $role));
        }

        if ($presence !== null && $presence !== '') {
            $query->where('presence_status', $presence);
        }

        if ($online === 'online') {
            $query->where('last_seen_at', '>=', now()->subMinutes(UserOnlinePresence::ONLINE_THRESHOLD_MINUTES));
        } elseif ($online === 'offline') {
            $query->where(function ($q) {
                $q->whereNull('last_seen_at')
                    ->orWhere('last_seen_at', '<', now()->subMinutes(UserOnlinePresence::ONLINE_THRESHOLD_MINUTES));
            });
        }

        /** @var Collection<int, User> $users */
        $users = $query->get();

        return [
            'summary' => $this->buildSummary($users),
            'users' => TeamDirectoryUserResource::collection($users)->resolve(),
        ];
    }

    /**
     * @param  Collection<int, User>  $users
     * @return array<string, mixed>
     */
    private function buildSummary(Collection $users): array
    {
        $byPresence = [];
        foreach (User::PRESENCE_STATUSES as $status) {
            $byPresence[$status] = 0;
        }

        $byRole = [
            'admin' => 0,
            'teacher' => 0,
            'manager' => 0,
        ];

        $online = 0;
        $offline = 0;

        foreach ($users as $user) {
            $status = $user->presence_status ?? User::PRESENCE_AVAILABLE;
            $byPresence[$status] = ($byPresence[$status] ?? 0) + 1;

            if (UserOnlinePresence::isOnline($user->last_seen_at)) {
                $online++;
            } else {
                $offline++;
            }

            foreach ($user->roles as $role) {
                $name = $role->name;
                if (array_key_exists($name, $byRole)) {
                    $byRole[$name]++;
                }
            }
        }

        $reachable = ($byPresence[User::PRESENCE_AVAILABLE] ?? 0)
            + ($byPresence[User::PRESENCE_IN_MEETING] ?? 0);

        return [
            'total' => $users->count(),
            'online' => $online,
            'offline' => $offline,
            'reachable_now' => $reachable,
            'by_presence' => $byPresence,
            'by_role' => $byRole,
        ];
    }
}
