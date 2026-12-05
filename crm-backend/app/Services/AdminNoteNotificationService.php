<?php

namespace App\Services;

use App\Models\AdminNote;
use App\Models\AdminNoteNotification;
use App\Models\User;
use App\Support\StructuredLog;
use Illuminate\Support\Collection;

class AdminNoteNotificationService
{
    /**
     * @param  list<int>  $adminIds
     */
    public function notifyTaggedAdmins(AdminNote $note, array $adminIds, ?int $actorId = null): void
    {
        $recipientIds = collect($adminIds)
            ->map(fn ($id) => (int) $id)
            ->filter(fn (int $id) => $id > 0)
            ->when($actorId !== null, fn ($ids) => $ids->reject(fn (int $id) => $id === $actorId))
            ->unique()
            ->values();

        foreach ($recipientIds as $userId) {
            AdminNoteNotification::query()->updateOrCreate(
                [
                    'admin_note_id' => $note->id,
                    'user_id' => $userId,
                ],
                [
                    'read_at' => null,
                ],
            );
        }

        if ($recipientIds->isNotEmpty()) {
            StructuredLog::domain('admin note notifications sent', [
                'noteId' => $note->id,
                'recipientIds' => $recipientIds->all(),
                'actorId' => $actorId,
            ]);
        }
    }

    public function unreadCount(User $user): int
    {
        return AdminNoteNotification::query()
            ->where('user_id', $user->id)
            ->whereNull('read_at')
            ->count();
    }

    /**
     * @return Collection<int, AdminNoteNotification>
     */
    public function listForUser(User $user, int $limit = 20): Collection
    {
        return AdminNoteNotification::query()
            ->with([
                'note.creator:id,name',
                'note.taggedAdmins:id,name',
            ])
            ->where('user_id', $user->id)
            ->latest('updated_at')
            ->limit($limit)
            ->get();
    }

    public function markAsRead(AdminNoteNotification $notification, User $user): void
    {
        if ((int) $notification->user_id !== (int) $user->id) {
            abort(403);
        }

        $notification->markAsRead();
    }

    public function markAllAsRead(User $user): int
    {
        return AdminNoteNotification::query()
            ->where('user_id', $user->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);
    }
}
