<?php

namespace App\Services;

use App\Events\MessageSent;
use App\Models\Chat;
use App\Models\Message;
use App\Models\User;
use App\Services\Chat\ChatCreationService;
use App\Services\Chat\ChatListingService;
use App\Services\Chat\ChatMembershipService;
use App\Services\Chat\ChatMessageMediaService;
use App\Services\Concerns\ValidatesChatMembership;
use Illuminate\Contracts\Pagination\CursorPaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Фасад мессенджера: делегує в Chat/* сервіси, зберігає публічний API для контролерів.
 */
class ChatService
{
    use ValidatesChatMembership;

    public function __construct(
        private readonly ChatListingService $listing,
        private readonly ChatMembershipService $membership,
        private readonly ChatCreationService $creation,
        private readonly MessageService $messageService,
        private readonly ChatMessageMediaService $mediaService,
    ) {}

    /**
     * @return array{active: Collection<int, Chat>, left: Collection<int, Chat>}
     */
    public function listChatsSplitForUser(User $user): array
    {
        return $this->listing->listChatsSplitForUser($user);
    }

    public function getMessages(
        Chat $chat,
        User $user,
        int $perPage = 25,
        ?string $cursor = null,
    ): CursorPaginator {
        return $this->listing->getMessages($chat, $user, $perPage, $cursor);
    }

    /**
     * @return array{0: Chat, 1: bool}
     */
    public function createChat(User $creator, array $userIds, ?string $title = null): array
    {
        return $this->creation->createChat($creator, $userIds, $title);
    }

    public function addParticipants(Chat $chat, User $actor, array $userIds): Chat
    {
        return $this->membership->addParticipants($chat, $actor, $userIds);
    }

    public function destroyChatForEveryone(Chat $chat): void
    {
        $this->membership->destroyChatForEveryone($chat);
    }

    public function sendMessage(
        Chat $chat,
        User $user,
        string $body,
        string $type = Message::TYPE_TEXT,
        ?int $parentId = null,
        ?int $forwardedFromUserId = null,
    ): Message {
        $pivot = $this->ensureActiveMember($chat, $user);
        $this->membership->ensureNotMuted($pivot);

        if ($this->isSilentObserverPivot($pivot)) {
            abort(403, 'Спостерігачі не можуть надсилати повідомлення.');
        }

        if ($parentId !== null) {
            $this->validateParentMessage($chat, $user, $parentId);
        }

        if ($forwardedFromUserId !== null) {
            $this->validateForwardedUser($forwardedFromUserId);
        }

        return DB::transaction(function () use ($chat, $user, $body, $type, $parentId, $forwardedFromUserId) {
            $message = $chat->messages()->create([
                'user_id' => $user->id,
                'parent_id' => $parentId,
                'forwarded_from_user_id' => $forwardedFromUserId,
                'message' => $body,
                'type' => $type,
            ]);

            $this->membership->incrementUnreadForRecipients($chat, $message, $user->id);
            $this->membership->markChatAsRead($chat, $user);

            $message = $this->messageService->loadMessageRelations($message);

            MessageSent::dispatch($message);

            return $message;
        });
    }

    public function sendMediaMessage(
        Chat $chat,
        User $user,
        \Illuminate\Http\UploadedFile $file,
        ?string $caption = null,
    ): Message {
        $pivot = $this->ensureActiveMember($chat, $user);
        $this->membership->ensureNotMuted($pivot);

        if ($this->isSilentObserverPivot($pivot)) {
            abort(403, 'Спостерігачі не можуть надсилати повідомлення.');
        }

        return DB::transaction(function () use ($chat, $user, $file, $caption) {
            $message = $this->mediaService->store($chat, $user, $file, $caption);

            $this->membership->incrementUnreadForRecipients($chat, $message, $user->id);
            $this->membership->markChatAsRead($chat, $user);

            $message = $this->messageService->loadMessageRelations($message);

            MessageSent::dispatch($message);

            return $message;
        });
    }

    public function updateMessage(Message $message, User $user, string $body): Message
    {
        return $this->messageService->updateMessage($message, $user, $body);
    }

    public function deleteMessage(Message $message, User $user, string $type): void
    {
        $this->messageService->deleteMessage($message, $user, $type);
    }

    public function toggleReaction(Message $message, User $user, string $emoji): array
    {
        return $this->messageService->toggleReaction($message, $user, $emoji);
    }

    public function clearHistory(Chat $chat, User $user): void
    {
        $this->membership->clearHistory($chat, $user);
    }

    public function leaveChat(Chat $chat, User $user): void
    {
        $this->membership->leaveChat($chat, $user);
    }

    public function joinChat(Chat $chat, User $user): void
    {
        $this->membership->joinChat($chat, $user);
    }

    public function markChatAsRead(Chat $chat, User $user): void
    {
        $this->membership->markChatAsRead($chat, $user);
    }

    public function rejoinChat(Chat $chat, User $user): Chat
    {
        return $this->membership->rejoinChat($chat, $user);
    }

    public function kickUser(Chat $chat, User $actor, int $targetUserId): Chat
    {
        return $this->membership->kickUser($chat, $actor, $targetUserId);
    }

    public function muteUser(
        Chat $chat,
        User $actor,
        int $targetUserId,
        ?int $durationMinutes,
        ?string $mutedUntilIso,
    ): Chat {
        return $this->membership->muteUser($chat, $actor, $targetUserId, $durationMinutes, $mutedUntilIso);
    }

    public function unmuteUser(Chat $chat, User $actor, int $targetUserId): Chat
    {
        return $this->membership->unmuteUser($chat, $actor, $targetUserId);
    }

    /**
     * @param  array<Message>  $messages
     */
    public function attachReactionMeta(array $messages, int $userId): void
    {
        $this->listing->attachReactionMeta($messages, $userId);
    }

    public function getMembershipPivotForMessages(Chat $chat, User $user): \stdClass
    {
        return $this->membership->getMembershipPivotForMessages($chat, $user);
    }

    private function validateParentMessage(Chat $chat, User $user, int $parentId): void
    {
        $pivot = $this->membership->getMembershipPivotForMessages($chat, $user);

        $exists = Message::query()
            ->where('id', $parentId)
            ->where('chat_id', $chat->id)
            ->visibleToUser($user, $pivot)
            ->exists();

        if (! $exists) {
            abort(422, 'Сообщение для ответа не найдено в этом чате.');
        }
    }

    private function validateForwardedUser(int $userId): void
    {
        if (! User::query()->whereKey($userId)->exists()) {
            abort(422, 'Пользователь для пересылки не найден.');
        }
    }
}
