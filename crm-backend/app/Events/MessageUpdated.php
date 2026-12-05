<?php

namespace App\Events;

use App\Http\Resources\MessageResource;
use App\Models\Message;
use App\Services\MessageService;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class MessageUpdated implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public Message $message,
    ) {
        //
    }

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('chat.'.$this->message->chat_id),
        ];
    }

    public function broadcastAs(): string
    {
        return 'message.updated';
    }

    public function broadcastWith(): array
    {
        $message = $this->message->fresh();
        if ($message === null) {
            return ['message' => []];
        }

        /** @var MessageService $service */
        $service = app(MessageService::class);
        $message = $service->loadMessageRelations($message);
        $message->setAttribute('reactions_summary', $service->reactionSummaryForMessage($message->id));
        $message->setAttribute('my_reactions', []);

        return [
            'message' => (new MessageResource($message))->resolve(),
        ];
    }
}
