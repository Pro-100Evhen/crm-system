<?php

namespace App\Services\Chat;

use App\Models\Chat;
use App\Models\Lesson;
use App\Models\Message;
use App\Services\MessageService;
use App\Support\LessonsTopicChat;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\Relation;

class LessonsTopicWelcomeService
{
    public const WELCOME_HEADER_PREFIX = '📅 Розклад занять групи';

    public const EMPTY_SCHEDULE_LINE = 'Найближчі заняття ще не заплановані.';

    public function __construct(
        private readonly MessageService $messageService,
    ) {}

    /**
     * Урок у вікні нагадувань: до початку ≤ 60 хв або заняття вже триває.
     */
    public function groupHasLessonsInReminderWindow(int $groupId): bool
    {
        return Lesson::query()
            ->where('group_id', $groupId)
            ->inReminderWindow()
            ->exists();
    }

    public function isStaleEmptyWelcomeMessage(string $body): bool
    {
        return str_contains($body, self::WELCOME_HEADER_PREFIX)
            && str_contains($body, self::EMPTY_SCHEDULE_LINE);
    }

    public function shouldHideStaleEmptyWelcome(Chat $chat): bool
    {
        if ($chat->topic_slug !== LessonsTopicChat::TOPIC_SLUG || $chat->group_id === null) {
            return false;
        }

        return $this->groupHasLessonsInReminderWindow((int) $chat->group_id);
    }

    /**
     * @param  Builder<Message>|Relation<Message, Chat, *>  $query
     */
    public function excludeStaleEmptyWelcomeFromQuery(Builder|Relation $query, Chat $chat): void
    {
        if (! $this->shouldHideStaleEmptyWelcome($chat)) {
            return;
        }

        $query->where(function (Builder $inner) {
            $inner->where('message', 'not like', '%'.self::WELCOME_HEADER_PREFIX.'%')
                ->orWhere('message', 'not like', '%'.self::EMPTY_SCHEDULE_LINE.'%');
        });
    }

    public function removeStaleEmptyWelcomeMessages(int $groupId): int
    {
        if (! $this->groupHasLessonsInReminderWindow($groupId)) {
            return 0;
        }

        $topic = LessonsTopicChat::resolveForGroup($groupId);
        if ($topic === null) {
            return 0;
        }

        $messages = Message::query()
            ->where('chat_id', $topic->id)
            ->where('message', 'like', '%'.self::WELCOME_HEADER_PREFIX.'%')
            ->where('message', 'like', '%'.self::EMPTY_SCHEDULE_LINE.'%')
            ->get();

        foreach ($messages as $message) {
            $this->messageService->deleteSystemMessage($message);
        }

        return $messages->count();
    }
}
