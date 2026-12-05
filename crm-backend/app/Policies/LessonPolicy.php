<?php

namespace App\Policies;

use App\Models\Lesson;
use App\Models\User;
use App\Support\RoleAccess;

class LessonPolicy
{
    public function viewAny(User $user): bool
    {
        return RoleAccess::canViewSchedule($user);
    }

    public function view(User $user, Lesson $lesson): bool
    {
        if ($user->hasAnyRole(['admin', 'manager'])) {
            return true;
        }

        if ($user->hasRole('teacher')) {
            return $this->teacherCanAccessLesson($user, $lesson);
        }

        if ($user->hasRole('student')) {
            return $this->studentCanAccessLesson($user, $lesson);
        }

        return false;
    }

    public function create(User $user): bool
    {
        return $user->hasRole('admin');
    }

    public function update(User $user, Lesson $lesson): bool
    {
        return $user->hasRole('admin');
    }

    public function delete(User $user, Lesson $lesson): bool
    {
        return $user->hasRole('admin');
    }

    public function markAttendance(User $user, Lesson $lesson): bool
    {
        if (! $user->hasRole('teacher')) {
            return false;
        }

        return $this->teacherCanAccessLesson($user, $lesson);
    }

    public function updateMeetingUrl(User $user, Lesson $lesson): bool
    {
        if (! $user->hasRole('teacher')) {
            return false;
        }

        $lesson->loadMissing('group');

        return (int) ($lesson->group?->teacher_id) === (int) $user->id;
    }

    public function createBulk(User $user): bool
    {
        return $user->hasRole('admin');
    }

    private function teacherCanAccessLesson(User $user, Lesson $lesson): bool
    {
        $lesson->loadMissing('group');

        if ((int) $lesson->teacher_id === (int) $user->id) {
            return true;
        }

        return (int) ($lesson->group?->teacher_id) === (int) $user->id;
    }

    private function studentCanAccessLesson(User $user, Lesson $lesson): bool
    {
        return $user->enrolledGroups()
            ->where('groups.id', $lesson->group_id)
            ->exists();
    }
}
