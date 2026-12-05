<?php

namespace App\Services;

use App\Events\MessageDeleted;
use App\Events\MessageUpdated;
use App\Events\ReactionToggled;
use App\Models\Message;
use App\Models\MessageReaction;
use App\Models\MessageUserDeleted;
use App\Models\User;
use App\Services\Concerns\ValidatesChatMembership;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class MessageService
{
    use ValidatesChatMembership;

    public function updateMessage(Message $message, User $user, string $body): Message
    {
        $this->ensureAuthor($message, $user);
        $this->ensureActiveMember($message->chat, $user);

        return DB::transaction(function () use ($message, $body) {
            $message->update(['message' => $body]);

            $fresh = $this->loadMessageRelations($message->fresh());
            $fresh->setAttribute('reactions_summary', $this->reactionSummaryForMessage($fresh->id));
            MessageUpdated::dispatch($fresh);

            return $fresh;
        });
    }

    public function deleteMessage(Message $message, User $user, string $type): void
    {
        $this->ensureActiveMember($message->chat, $user);

        if ($type === Message::DELETE_FOR_EVERYONE) {
            $this->ensureAuthor($message, $user);
            $this->deleteSystemMessage($message);

            return;
        }

        if ($type === Message::DELETE_FOR_ME) {
            DB::transaction(function () use ($message, $user) {
                MessageUserDeleted::query()->firstOrCreate([
                    'message_id' => $message->id,
                    'user_id' => $user->id,
                ]);
            });

            return;
        }

        abort(422, 'Недопустимый тип удаления.');
    }

    /** Видалення системним кодом (нагадування, welcome) без перевірки учасника. */
    public function deleteSystemMessage(Message $message): void
    {
        $messageId = $message->id;
        $chatId = $message->chat_id;

        DB::transaction(fn () => $message->delete());
        MessageDeleted::dispatch($messageId, $chatId);
    }

    public function toggleReaction(Message $message, User $user, string $emoji): array
    {
        $this->ensureActiveMember($message->chat, $user);

        $emoji = mb_substr(trim($emoji), 0, MessageReaction::MAX_REACTION_LENGTH);

        if ($emoji === '') {
            abort(422, 'Реакция не может быть пустой.');
        }

        return DB::transaction(function () use ($message, $user, $emoji) {
            $existing = MessageReaction::query()
                ->where('message_id', $message->id)
                ->where('user_id', $user->id)
                ->where('reaction', $emoji)
                ->lockForUpdate()
                ->first();

            if ($existing) {
                $existing->delete();
                $added = false;
            } else {
                MessageReaction::create([
                    'message_id' => $message->id,
                    'user_id' => $user->id,
                    'reaction' => $emoji,
                ]);
                $added = true;
            }

            $reactions = $this->reactionSummaryForMessage($message->id);

            ReactionToggled::dispatch(
                $message->id,
                $message->chat_id,
                $reactions,
                $user->id,
                $emoji,
                $added,
            );

            return [
                'added' => $added,
                'reactions' => $reactions,
                'my_reactions' => $this->userReactionsForMessage($message->id, $user->id),
            ];
        });
    }

    /**
     * @param  array<int>  $messageIds
     * @return array<int, array<string, int>>
     */
    public function reactionSummariesForMessages(array $messageIds): array
    {
        if ($messageIds === []) {
            return [];
        }

        return MessageReaction::query()
            ->whereIn('message_id', $messageIds)
            ->select('message_id', 'reaction', DB::raw('COUNT(*) as count'))
            ->groupBy('message_id', 'reaction')
            ->get()
            ->groupBy('message_id')
            ->map(fn (Collection $rows) => $rows->mapWithKeys(
                fn ($row) => [$row->reaction => (int) $row->count]
            )->all())
            ->all();
    }

    /**
     * @param  array<int>  $messageIds
     * @return array<int, list<string>>
     */
    public function userReactionsForMessages(array $messageIds, int $userId): array
    {
        if ($messageIds === []) {
            return [];
        }

        return MessageReaction::query()
            ->where('user_id', $userId)
            ->whereIn('message_id', $messageIds)
            ->get()
            ->groupBy('message_id')
            ->map(fn (Collection $rows) => $rows->pluck('reaction')->values()->all())
            ->all();
    }

    /**
     * @return array<string, int>
     */
    public function reactionSummaryForMessage(int $messageId): array
    {
        return MessageReaction::query()
            ->where('message_id', $messageId)
            ->select('reaction', DB::raw('COUNT(*) as count'))
            ->groupBy('reaction')
            ->pluck('count', 'reaction')
            ->map(fn ($count) => (int) $count)
            ->all();
    }

    /**
     * @return list<string>
     */
    public function userReactionsForMessage(int $messageId, int $userId): array
    {
        return MessageReaction::query()
            ->where('message_id', $messageId)
            ->where('user_id', $userId)
            ->pluck('reaction')
            ->all();
    }

    public function loadMessageRelations(Message $message): Message
    {
        return $message->loadMissing([
            'user:id,name,email',
            'parent.user:id,name,email',
            'forwardedFromUser:id,name,email',
        ]);
    }

    private function ensureAuthor(Message $message, User $user): void
    {
        if ($message->user_id !== $user->id) {
            abort(403, 'Изменять сообщение может только автор.');
        }
    }
}
