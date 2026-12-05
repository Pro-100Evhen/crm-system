<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Персональне сповілення: користувача додали до чату або повністю прибрали з chat_user (кік).
 *
 * @param  array<string, mixed>|null  $chatPayload  resolved ChatResource для одержувача (лише для added_to_chat)
 */
class UserChatMembershipChanged implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public const ACTION_ADDED = 'added_to_chat';

    public const ACTION_REMOVED = 'removed_from_chat';

    public function __construct(
        public int $recipientUserId,
        public string $action,
        public int $chatId,
        public ?array $chatPayload = null,
    ) {
        if (! in_array($action, [self::ACTION_ADDED, self::ACTION_REMOVED], true)) {
            throw new \InvalidArgumentException('Invalid membership action: '.$action);
        }
    }

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('user.'.$this->recipientUserId),
        ];
    }

    public function broadcastAs(): string
    {
        return 'user.chat.membership';
    }

    public function broadcastWith(): array
    {
        return [
            'action' => $this->action,
            'chat_id' => $this->chatId,
            'chat' => $this->chatPayload,
        ];
    }
}
