<?php

namespace App\Support;

use App\Models\AdminNote;
use App\Models\User;

class AdminNoteAudience
{
    /** @var list<string> */
    public const ROLES = [
        'admin',
        'teacher',
        'manager',
    ];

    public function isVisibleTo(User $viewer, AdminNote $note): bool
    {
        if ($viewer->hasRole('admin')) {
            return true;
        }

        $roles = $note->audience_roles ?? [];
        $userIds = array_map('intval', $note->audience_user_ids ?? []);

        if ($roles === [] && $userIds === []) {
            return true;
        }

        if (in_array($viewer->id, $userIds, true)) {
            return true;
        }

        if ($note->created_by === $viewer->id) {
            return true;
        }

        foreach ($roles as $role) {
            if ($viewer->hasRole($role)) {
                return true;
            }
        }

        return false;
    }

    public function visibleCount(User $viewer): int
    {
        return AdminNote::query()
            ->get(['id', 'audience_roles', 'audience_user_ids', 'created_by'])
            ->filter(fn (AdminNote $note) => $this->isVisibleTo($viewer, $note))
            ->count();
    }

    /**
     * @param  list<string>|null  $roles
     * @return list<string>
     */
    public function normalizeRoles(?array $roles): array
    {
        if ($roles === null) {
            return [];
        }

        return array_values(array_unique(array_filter(
            array_map(static fn ($role) => is_string($role) ? trim($role) : '', $roles),
            fn (string $role) => $role !== '' && in_array($role, self::ROLES, true),
        )));
    }

    /**
     * @param  list<int|string>|null  $userIds
     * @return list<int>
     */
    public function normalizeUserIds(?array $userIds): array
    {
        if ($userIds === null) {
            return [];
        }

        return array_values(array_unique(array_filter(
            array_map(static fn ($id) => (int) $id, $userIds),
            fn (int $id) => $id > 0,
        )));
    }
}
