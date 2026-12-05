<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Chat\DeleteMessageRequest;
use App\Http\Requests\Chat\ToggleReactionRequest;
use App\Http\Requests\Chat\UpdateMessageRequest;
use App\Http\Resources\MessageResource;
use App\Models\Chat;
use App\Models\Message;
use App\Services\ChatService;
use App\Services\Concerns\ValidatesChatMembership;
use Illuminate\Http\JsonResponse;

class MessageController extends Controller
{
    use ValidatesChatMembership;

    public function __construct(
        private readonly ChatService $chatService,
    ) {}

    public function update(UpdateMessageRequest $request, Chat $chat, Message $message): JsonResponse
    {
        $this->ensureMessageInChat($chat, $message);

        $updated = $this->chatService->updateMessage(
            $message,
            $request->user(),
            $request->validated('message'),
        );

        $this->chatService->attachReactionMeta([$updated], $request->user()->id);

        return response()->json([
            'status' => 'success',
            'message' => 'Сообщение обновлено',
            'data' => new MessageResource($updated),
        ]);
    }

    public function destroy(DeleteMessageRequest $request, Chat $chat, Message $message): JsonResponse
    {
        $this->ensureMessageInChat($chat, $message);

        $this->chatService->deleteMessage(
            $message,
            $request->user(),
            $request->validated('type'),
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Сообщение удалено',
        ]);
    }

    public function toggleReaction(
        ToggleReactionRequest $request,
        Chat $chat,
        Message $message,
    ): JsonResponse {
        $this->ensureMessageInChat($chat, $message);

        $result = $this->chatService->toggleReaction(
            $message,
            $request->user(),
            $request->validated('reaction'),
        );

        return response()->json([
            'status' => 'success',
            'data' => $result,
        ]);
    }
}
