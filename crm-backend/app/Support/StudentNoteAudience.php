<?php

namespace App\Support;

use App\Models\StudentNote;
use App\Models\User;

class StudentNoteAudience
{
    /** @var list<string> */
    public const ROLES = [
        'admin',
        'teacher',
        'manager',
    ];

    public function isVisibleTo(User $viewer, StudentNote $note): bool
    {
        if ($viewer->hasRole('admin')) {
            return true;
        }

        if (! $note->is_active && $note->created_by !== $viewer->id) {
            return false;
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

    /**
     * @param  list<int>  $studentIds
     * @return array<int, int>
     */
    public function activeCountsForStudents(array $studentIds, User $viewer): array
    {
        if ($studentIds === []) {
            return [];
        }

        $counts = array_fill_keys($studentIds, 0);

        $notes = StudentNote::query()
            ->whereIn('student_id', $studentIds)
            ->where('is_active', true)
            ->get(['id', 'student_id', 'is_active', 'audience_roles', 'audience_user_ids', 'created_by']);

        foreach ($notes as $note) {
            if ($this->isVisibleTo($viewer, $note)) {
                $counts[$note->student_id] = ($counts[$note->student_id] ?? 0) + 1;
            }
        }

        return $counts;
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
