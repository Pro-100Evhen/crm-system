<?php

namespace App\Services;

use App\Models\AdminNoteNotification;
use App\Models\JobApplication;
use App\Models\StudentNoteNotification;
use App\Models\User;
use App\Support\StructuredLog;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class UserNotificationService
{
    public function __construct(
        private readonly AdminNoteNotificationService $noteNotifications,
        private readonly StudentNoteNotificationService $studentNoteNotifications,
        private readonly ChatService $chatService,
        private readonly FriendshipService $friendshipService,
    ) {}

    public function unreadCount(User $user): int
    {
        return $this->collectForUser($user, 50)
            ->filter(fn (array $item) => ! $item['read'])
            ->count();
    }

    /**
     * @return list<array{
     *     key: string,
     *     type: string,
     *     title: string,
     *     subtitle: string|null,
     *     created_at: string|null,
     *     read: bool,
     *     href: string,
     *     meta: array<string, mixed>
     * }>
     */
    public function listForUser(User $user, int $limit = 20): array
    {
        return $this->collectForUser($user, $limit)
            ->take($limit)
            ->values()
            ->all();
    }

    public function markAsRead(User $user, string $key): void
    {
        if (str_starts_with($key, 'note:')) {
            $id = (int) substr($key, 5);
            $notification = AdminNoteNotification::query()->findOrFail($id);
            $this->noteNotifications->markAsRead($notification, $user);

            StructuredLog::domain('notification marked read', [
                'userId' => $user->id,
                'key' => $key,
                'type' => 'note',
            ]);

            return;
        }

        if (str_starts_with($key, 'student_note:')) {
            $id = (int) substr($key, 13);
            $notification = StudentNoteNotification::query()->findOrFail($id);
            $this->studentNoteNotifications->markAsRead($notification, $user);

            StructuredLog::domain('notification marked read', [
                'userId' => $user->id,
                'key' => $key,
                'type' => 'student_note',
            ]);

            return;
        }

        if (str_starts_with($key, 'chat:')) {
            $chatId = (int) substr($key, 5);
            $chat = $user->chats()->where('chats.id', $chatId)->firstOrFail();
            $this->chatService->markChatAsRead($chat, $user);

            StructuredLog::domain('notification marked read', [
                'userId' => $user->id,
                'key' => $key,
                'type' => 'chat',
                'chatId' => $chatId,
            ]);

            return;
        }

        if (str_starts_with($key, 'system:')) {
            $id = substr($key, 7);
            /** @var DatabaseNotification $notification */
            $notification = $user->notifications()->where('id', $id)->firstOrFail();
            $notification->markAsRead();

            StructuredLog::domain('notification marked read', [
                'userId' => $user->id,
                'key' => $key,
                'type' => 'system',
            ]);

            return;
        }

        abort(422, 'Невідомий тип сповіщення.');
    }

    public function markAllAsRead(User $user): int
    {
        $updated = 0;

        $updated += $this->noteNotifications->markAllAsRead($user);
        $updated += $this->studentNoteNotifications->markAllAsRead($user);

        $split = $this->chatService->listChatsSplitForUser($user);
        foreach ($split['active'] as $chat) {
            $unread = (int) ($chat->unread_count ?? 0);
            if ($unread <= 0) {
                continue;
            }

            $this->chatService->markChatAsRead($chat, $user);
            $updated++;
        }

        $unreadSystem = $user->unreadNotifications()->count();
        if ($unreadSystem > 0) {
            $user->unreadNotifications->markAsRead();
            $updated += $unreadSystem;
        }

        StructuredLog::domain('notifications marked all read', [
            'userId' => $user->id,
            'updated' => $updated,
        ]);

        return $updated;
    }

    /**
     * @return Collection<int, array{
     *     key: string,
     *     type: string,
     *     title: string,
     *     subtitle: string|null,
     *     created_at: string|null,
     *     read: bool,
     *     href: string,
     *     meta: array<string, mixed>
     * }>
     */
    private function collectForUser(User $user, int $fetchLimit): Collection
    {
        $items = collect();

        $items = $items->concat(
            $this->noteNotifications
                ->listForUser($user, $fetchLimit)
                ->map(fn (AdminNoteNotification $notification) => $this->mapNoteNotification($notification, $user)),
        );

        $items = $items->concat(
            $this->studentNoteNotifications
                ->listForUser($user, $fetchLimit)
                ->map(fn (StudentNoteNotification $notification) => $this->mapStudentNoteNotification($notification, $user)),
        );

        $split = $this->chatService->listChatsSplitForUser($user);
        foreach ($split['active'] as $chat) {
            $unread = (int) ($chat->unread_count ?? 0);
            if ($unread <= 0) {
                continue;
            }

            $latest = $chat->latestMessage;
            $chatTitle = $chat->title ?: $this->resolvePrivateChatTitle($chat, $user);
            $preview = $latest?->message
                ? mb_strimwidth((string) $latest->message, 0, 120, '…')
                : null;

            $items->push([
                'key' => 'chat:'.$chat->id,
                'type' => 'chat',
                'title' => $chatTitle,
                'subtitle' => $preview,
                'created_at' => $latest?->created_at?->toIso8601String()
                    ?? $chat->updated_at?->toIso8601String(),
                'read' => false,
                'href' => '/communication?chat='.$chat->id,
                'meta' => [
                    'chat_id' => $chat->id,
                    'unread_count' => $unread,
                    'sender_name' => $latest?->user?->name,
                ],
            ]);
        }

        $items = $items->concat(
            $user->notifications()
                ->latest()
                ->limit($fetchLimit)
                ->get()
                ->filter(fn (DatabaseNotification $notification) => $this->isActiveApplicationNotification($notification))
                ->map(fn (DatabaseNotification $notification) => $this->mapDatabaseNotification($notification)),
        );

        $pendingFriends = $this->friendshipService->listPendingIncoming($user);
        foreach ($pendingFriends as $friendship) {
            $requester = $friendship->user;
            if (! $requester) {
                continue;
            }

            $items->push([
                'key' => 'friend:'.$friendship->id,
                'type' => 'friend_request',
                'title' => $requester->name,
                'subtitle' => null,
                'created_at' => $friendship->created_at?->toIso8601String(),
                'read' => false,
                'href' => '/communication/friends',
                'meta' => [
                    'friendship_id' => $friendship->id,
                    'user_id' => $requester->id,
                ],
            ]);
        }

        return $items
            ->sortByDesc(fn (array $item) => Carbon::parse($item['created_at'] ?? now())->timestamp)
            ->values();
    }

    /**
     * @return array{
     *     key: string,
     *     type: string,
     *     title: string,
     *     subtitle: string|null,
     *     created_at: string|null,
     *     read: bool,
     *     href: string,
     *     meta: array<string, mixed>
     * }
     */
    private function mapNoteNotification(AdminNoteNotification $notification, User $user): array
    {
        $note = $notification->note;
        $title = filled($note?->title)
            ? (string) $note->title
            : mb_strimwidth((string) ($note?->body ?? ''), 0, 80, '…');

        $href = $user->hasRole('admin') ? '/admin/notes' : '/';

        return [
            'key' => 'note:'.$notification->id,
            'type' => 'note',
            'title' => $title,
            'subtitle' => $note?->creator?->name
                ? 'Від: '.$note->creator->name
                : null,
            'created_at' => $notification->updated_at?->toIso8601String()
                ?? $notification->created_at?->toIso8601String(),
            'read' => $notification->read_at !== null,
            'href' => $href,
            'meta' => [
                'note_id' => $note?->id,
                'note_type' => $note?->type,
                'note_color' => $note?->color,
            ],
        ];
    }

    /**
     * @return array{
     *     key: string,
     *     type: string,
     *     title: string,
     *     subtitle: string|null,
     *     created_at: string|null,
     *     read: bool,
     *     href: string,
     *     meta: array<string, mixed>
     * }
     */
    private function mapStudentNoteNotification(StudentNoteNotification $notification, User $user): array
    {
        $note = $notification->note;
        $student = $note?->student;
        $title = mb_strimwidth((string) ($note?->body ?? ''), 0, 80, '…');
        $studentName = $student?->name;

        $href = match (true) {
            $user->hasRole('admin') && $student !== null => '/admin/groups?studentNotes='.$student->id,
            $user->hasRole('teacher') && $student !== null => '/teacher?studentNotes='.$student->id,
            default => '/',
        };

        return [
            'key' => 'student_note:'.$notification->id,
            'type' => 'student_note',
            'title' => $title,
            'subtitle' => $studentName
                ? 'Студент: '.$studentName
                : ($note?->creator?->name ? 'Від: '.$note->creator->name : null),
            'created_at' => $notification->updated_at?->toIso8601String()
                ?? $notification->created_at?->toIso8601String(),
            'read' => $notification->read_at !== null,
            'href' => $href,
            'meta' => [
                'note_id' => $note?->id,
                'student_id' => $student?->id,
                'note_type' => $note?->type,
                'note_color' => $note?->color,
            ],
        ];
    }

    /**
     * @return array{
     *     key: string,
     *     type: string,
     *     title: string,
     *     subtitle: string|null,
     *     created_at: string|null,
     *     read: bool,
     *     href: string,
     *     meta: array<string, mixed>
     * }
     */
    private function mapDatabaseNotification(DatabaseNotification $notification): array
    {
        /** @var array<string, mixed> $data */
        $data = $notification->data;

        return [
            'key' => 'system:'.$notification->id,
            'type' => (string) ($data['type'] ?? 'system'),
            'title' => (string) ($data['title'] ?? ''),
            'subtitle' => isset($data['subtitle']) ? (string) $data['subtitle'] : null,
            'created_at' => $notification->created_at?->toIso8601String(),
            'read' => $notification->read_at !== null,
            'href' => (string) ($data['href'] ?? '/'),
            'meta' => is_array($data['meta'] ?? null) ? $data['meta'] : [],
        ];
    }

    private function resolvePrivateChatTitle(\App\Models\Chat $chat, User $user): string
    {
        $other = $chat->users
            ?->first(fn ($participant) => (int) $participant->id !== (int) $user->id);

        return $other?->name ?? 'Чат';
    }

    private function isActiveApplicationNotification(DatabaseNotification $notification): bool
    {
        /** @var array<string, mixed> $data */
        $data = $notification->data;
        $type = $data['type'] ?? null;

        if ($type === 'registration_request') {
            $userId = (int) ($data['meta']['user_id'] ?? 0);
            if ($userId <= 0) {
                return true;
            }

            $applicant = User::query()->find($userId);

            return $applicant !== null && $applicant->status === User::STATUS_PENDING;
        }

        if ($type === 'job_application') {
            $applicationId = (int) ($data['meta']['application_id'] ?? 0);
            if ($applicationId <= 0) {
                return true;
            }

            $application = JobApplication::query()->find($applicationId);

            return $application !== null && $application->isPending();
        }

        return true;
    }
}
