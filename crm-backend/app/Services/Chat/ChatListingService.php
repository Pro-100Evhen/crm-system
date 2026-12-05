<?php

namespace App\Services\Chat;

use App\Models\Chat;
use App\Models\Message;
use App\Models\User;
use App\Services\MessageService;
use App\Support\ChatKinds;
use Illuminate\Contracts\Pagination\CursorPaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class ChatListingService
{
    public function __construct(
        private readonly ChatMembershipService $membership,
        private readonly MessageService $messageService,
        private readonly LessonsTopicWelcomeService $lessonsTopicWelcome,
    ) {}

    /**
     * @return array{active: Collection<int, Chat>, left: Collection<int, Chat>}
     */
    public function listChatsSplitForUser(User $user): array
    {
        $pivotColumns = [
            'unread_count',
            'last_read_at',
            'history_cleared_at',
            'left_at',
            'is_owner',
            'role',
            'is_silent',
            'muted_until',
            'visible_since',
        ];

        $active = $user->chats()
            ->wherePivotNull('left_at')
            ->whereNull('chats.parent_chat_id')
            ->withPivot($pivotColumns)
            ->with(['latestMessage.user', 'visibleUsers'])
            ->withMax('messages as last_message_at', 'created_at')
            ->orderByDesc('last_message_at')
            ->orderByDesc('chats.updated_at')
            ->get();

        $left = $user->chats()
            ->wherePivotNotNull('left_at')
            ->whereNull('chats.parent_chat_id')
            ->withPivot($pivotColumns)
            ->with(['latestMessage.user', 'visibleUsers'])
            ->withMax('messages as last_message_at', 'created_at')
            ->orderByDesc('last_message_at')
            ->orderByDesc('chats.updated_at')
            ->get();

        $this->decorateChatsCollectionForUser($active, $user);
        $this->decorateChatsCollectionForUser($left, $user);

        return [
            'active' => $active,
            'left' => $left,
        ];
    }

    public function getMessages(
        Chat $chat,
        User $user,
        int $perPage = 25,
        ?string $cursor = null,
    ): CursorPaginator {
        $pivot = $this->membership->getMembershipPivotForMessages($chat, $user);

        if ($pivot->left_at === null) {
            $this->membership->markChatAsRead($chat, $user);
        }

        $messagesQuery = $chat->messagesWithAuthor()
            ->visibleToUser($user, $pivot);

        $this->lessonsTopicWelcome->excludeStaleEmptyWelcomeFromQuery($messagesQuery, $chat);

        $paginator = $messagesQuery->cursorPaginate(
            perPage: $perPage,
            columns: ['*'],
            cursorName: 'cursor',
            cursor: $cursor,
        );

        $this->attachReactionMeta($paginator->items(), $user->id);

        return $paginator;
    }

    /**
     * @param  array<Message>  $messages
     */
    public function attachReactionMeta(array $messages, int $userId): void
    {
        if ($messages === []) {
            return;
        }

        $ids = array_map(fn (Message $m) => $m->id, $messages);
        $summaries = $this->messageService->reactionSummariesForMessages($ids);
        $mine = $this->messageService->userReactionsForMessages($ids, $userId);

        foreach ($messages as $message) {
            $message->setAttribute('reactions_summary', $summaries[$message->id] ?? []);
            $message->setAttribute('my_reactions', $mine[$message->id] ?? []);
        }
    }

    private function decorateChatsCollectionForUser(Collection $chats, User $user): void
    {
        $chats->each(function (Chat $chat) use ($user): void {
            if (($chat->kind ?? null) === ChatKinds::CLASS_ROOM) {
                $topicUnread = (int) DB::table('chat_user')
                    ->join('chats', 'chats.id', '=', 'chat_user.chat_id')
                    ->where('chats.parent_chat_id', $chat->id)
                    ->where('chat_user.user_id', $user->id)
                    ->whereNull('chat_user.left_at')
                    ->sum('chat_user.unread_count');

                $chat->unread_count = $topicUnread;
            } else {
                $chat->unread_count = (int) ($chat->pivot->unread_count ?? 0);
            }

            $chat->is_frozen = false;

            $pivotDto = (object) [
                'visible_since' => $chat->pivot->visible_since,
                'history_cleared_at' => $chat->pivot->history_cleared_at,
                'left_at' => $chat->pivot->left_at,
                'created_at' => $chat->pivot->created_at,
            ];

            $latest = Message::query()
                ->where('chat_id', $chat->id)
                ->visibleToUser($user, $pivotDto)
                ->latestFirst()
                ->first();

            if ($latest !== null) {
                $latest->loadMissing([
                    'user:id,name,email',
                    'parent' => fn ($q) => $q->with('user:id,name,email'),
                    'forwardedFromUser:id,name,email',
                ]);
            }

            $chat->setRelation('latestMessage', $latest);
        });
    }
}
