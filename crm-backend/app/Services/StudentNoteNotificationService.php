<?php

namespace App\Services;

use App\Models\StudentNote;
use App\Models\StudentNoteNotification;
use App\Models\User;
use App\Support\StructuredLog;
use App\Support\StudentNoteAudience;
use Illuminate\Support\Collection;

class StudentNoteNotificationService
{
    public function __construct(
        private readonly StudentNoteAudience $audience,
        private readonly StudentAccessService $studentAccessService,
    ) {}

    /**
     * @param  list<int>  $recipientIds
     */
    public function notifyRecipients(StudentNote $note, array $recipientIds, ?int $actorId = null): void
    {
        $recipientIds = collect($recipientIds)
            ->map(fn ($id) => (int) $id)
            ->filter(fn (int $id) => $id > 0)
            ->when($actorId !== null, fn (Collection $ids) => $ids->reject(fn (int $id) => $id === $actorId))
            ->unique()
            ->values();

        foreach ($recipientIds as $userId) {
            StudentNoteNotification::query()->updateOrCreate(
                [
                    'student_note_id' => $note->id,
                    'user_id' => $userId,
                ],
                [
                    'read_at' => null,
                ],
            );
        }

        if ($recipientIds->isNotEmpty()) {
            StructuredLog::domain('student note notifications sent', [
                'noteId' => $note->id,
                'studentId' => $note->student_id,
                'recipientIds' => $recipientIds->all(),
                'actorId' => $actorId,
            ]);
        }
    }

    /**
     * @return list<int>
     */
    public function resolveRecipientIds(StudentNote $note, User $student): array
    {
        $recipientIds = collect(array_map('intval', $note->audience_user_ids ?? []));
        $roles = $note->audience_roles ?? [];

        if (in_array('admin', $roles, true)) {
            $recipientIds = $recipientIds->merge(User::role('admin')->pluck('id'));
        }

        if (in_array('manager', $roles, true)) {
            $recipientIds = $recipientIds->merge(User::role('manager')->pluck('id'));
        }

        if (in_array('teacher', $roles, true)) {
            $recipientIds = $recipientIds->merge($this->studentTeacherIds($student));
        }

        if ($roles === [] && $recipientIds->isEmpty()) {
            $recipientIds = $recipientIds
                ->merge(User::role(['admin', 'manager'])->pluck('id'))
                ->merge($this->studentTeacherIds($student));
        }

        return $recipientIds
            ->map(fn ($id) => (int) $id)
            ->filter(fn (int $id) => $id > 0)
            ->unique()
            ->filter(function (int $userId) use ($note, $student) {
                $user = User::query()->find($userId);

                return $user instanceof User
                    && $this->studentAccessService->canUserManageStudent($user, $student)
                    && $this->audience->isVisibleTo($user, $note);
            })
            ->values()
            ->all();
    }

    public function unreadCount(User $user): int
    {
        return StudentNoteNotification::query()
            ->where('user_id', $user->id)
            ->whereNull('read_at')
            ->count();
    }

    /**
     * @return \Illuminate\Support\Collection<int, StudentNoteNotification>
     */
    public function listForUser(User $user, int $limit = 20): Collection
    {
        return StudentNoteNotification::query()
            ->with([
                'note.student:id,name',
                'note.creator:id,name',
            ])
            ->where('user_id', $user->id)
            ->latest('updated_at')
            ->limit($limit)
            ->get();
    }

    public function markAsRead(StudentNoteNotification $notification, User $user): void
    {
        if ((int) $notification->user_id !== (int) $user->id) {
            abort(403);
        }

        $notification->markAsRead();
    }

    public function markAllAsRead(User $user): int
    {
        return StudentNoteNotification::query()
            ->where('user_id', $user->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);
    }

    /**
     * @return Collection<int, int>
     */
    private function studentTeacherIds(User $student): Collection
    {
        return $student->enrolledGroups()
            ->whereNotNull('teacher_id')
            ->pluck('teacher_id')
            ->map(fn ($id) => (int) $id)
            ->filter(fn (int $id) => $id > 0);
    }
}
