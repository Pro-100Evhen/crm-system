<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Chat\AddChatParticipantsRequest;
use App\Http\Requests\Chat\KickChatUserRequest;
use App\Http\Requests\Chat\MuteChatUserRequest;
use App\Http\Requests\Chat\StoreChatMediaRequest;
use App\Http\Requests\Chat\StoreChatRequest;
use App\Http\Requests\Chat\StoreMessageRequest;
use App\Http\Requests\Chat\UnmuteChatUserRequest;
use App\Http\Resources\ChatResource;
use App\Http\Resources\MessageResource;
use App\Models\Chat;
use App\Services\ChatService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

class ChatController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private readonly ChatService $chatService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $split = $this->chatService->listChatsSplitForUser($request->user());

        return response()->json([
            'status' => 'success',
            'data' => [
                'active' => ChatResource::collection($split['active']),
                'left' => ChatResource::collection($split['left']),
            ],
        ]);
    }

    public function show(Request $request, Chat $chat): JsonResponse
    {
        $forResource = $request->user()
            ->chats()
            ->where('chats.id', $chat->id)
            ->withPivot(
                'unread_count',
                'last_read_at',
                'history_cleared_at',
                'left_at',
                'is_owner',
                'role',
                'is_silent',
                'muted_until',
                'visible_since',
            )
            ->with(['latestMessage.user', 'visibleUsers', 'student:id,name', 'group:id,name,default_lesson_url'])
            ->first();

        abort_unless($forResource !== null, 403, 'Немає доступу до чату.');

        return response()->json([
            'status' => 'success',
            'data' => new ChatResource($forResource),
        ]);
    }

    public function messages(Request $request, Chat $chat): JsonResponse
    {
        $perPage = min((int) $request->query('per_page', 25), 50);
        $cursor = $request->query('cursor');

        $paginator = $this->chatService->getMessages(
            $chat,
            $request->user(),
            $perPage,
            is_string($cursor) && $cursor !== '' ? $cursor : null,
        );

        return response()->json([
            'status' => 'success',
            'data' => [
                'messages' => MessageResource::collection($paginator->items()),
                'pagination' => [
                    'per_page' => $paginator->perPage(),
                    'next_cursor' => $paginator->nextCursor()?->encode(),
                    'prev_cursor' => $paginator->previousCursor()?->encode(),
                    'has_more' => $paginator->hasMorePages(),
                ],
            ],
        ]);
    }

    public function store(StoreChatRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();

            [$chat, $created] = $this->chatService->createChat(
                $request->user(),
                $validated['user_ids'],
                $validated['title'] ?? null,
            );

            return response()->json([
                'status' => 'success',
                'message' => $created ? 'Чат создан' : 'Существующий приватный чат найден',
                'data' => new ChatResource(
                    $request->user()
                        ->chats()
                        ->where('chats.id', $chat->id)
                        ->withPivot(
                            'unread_count',
                            'last_read_at',
                            'history_cleared_at',
                            'left_at',
                            'is_owner',
                            'muted_until',
                            'visible_since',
                        )
                        ->with(['latestMessage.user', 'visibleUsers'])
                        ->first()
                    ?? $chat
                ),
            ], $created ? 201 : 200);
        } catch (ValidationException $e) {
            throw $e;
        } catch (HttpExceptionInterface $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);

            return response()->json([
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function markAsRead(Request $request, Chat $chat): JsonResponse
    {
        $this->chatService->markChatAsRead($chat, $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Чат отмечен как прочитанный',
            'data' => [
                'unread_count' => 0,
            ],
        ]);
    }

    public function clearHistory(Request $request, Chat $chat): JsonResponse
    {
        $this->chatService->clearHistory($chat, $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'История чата очищена для вас',
        ]);
    }

    public function leave(Request $request, Chat $chat): JsonResponse
    {
        $this->chatService->leaveChat($chat, $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Вы покинули чат',
            'data' => [
                'left_permanently' => true,
            ],
        ]);
    }

    public function join(Request $request, Chat $chat): JsonResponse
    {
        $this->chatService->joinChat($chat, $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Вы снова в чате',
            'data' => [
                'is_frozen' => false,
            ],
        ]);
    }

    public function addParticipants(AddChatParticipantsRequest $request, Chat $chat): JsonResponse
    {
        $validated = $request->validated();
        $updated = $this->chatService->addParticipants(
            $chat,
            $request->user(),
            $validated['user_ids'],
        );

        $forResource = $request->user()
            ->chats()
            ->where('chats.id', $updated->id)
            ->withPivot(
                'unread_count',
                'last_read_at',
                'history_cleared_at',
                'left_at',
                'is_owner',
                'muted_until',
                'visible_since',
            )
            ->with(['latestMessage.user', 'visibleUsers'])
            ->first();

        return response()->json([
            'status' => 'success',
            'message' => 'Учасників оновлено',
            'data' => new ChatResource($forResource ?? $updated),
        ]);
    }

    public function muteUser(MuteChatUserRequest $request, Chat $chat): JsonResponse
    {
        $validated = $request->validated();

        $updated = $this->chatService->muteUser(
            $chat,
            $request->user(),
            (int) $validated['user_id'],
            isset($validated['duration_minutes']) ? (int) $validated['duration_minutes'] : null,
            $validated['muted_until'] ?? null,
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Користувача замучено',
            'data' => new ChatResource($updated),
        ]);
    }

    public function unmuteUser(UnmuteChatUserRequest $request, Chat $chat): JsonResponse
    {
        $validated = $request->validated();

        $updated = $this->chatService->unmuteUser(
            $chat,
            $request->user(),
            (int) $validated['user_id'],
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Мут знято',
            'data' => new ChatResource($updated),
        ]);
    }

    public function kickUser(KickChatUserRequest $request, Chat $chat): JsonResponse
    {
        try {
            $validated = $request->validated();

            $updated = $this->chatService->kickUser(
                $chat,
                $request->user(),
                (int) $validated['user_id'],
            );

            return response()->json([
                'status' => 'success',
                'message' => 'Користувача видалено з чату',
                'data' => new ChatResource($updated),
            ]);
        } catch (ValidationException $e) {
            throw $e;
        } catch (HttpExceptionInterface $e) {
            throw $e;
        } catch (Throwable $e) {
            Log::error($e->getMessage(), [
                'exception' => $e,
                'chat_id' => $chat->id,
                'user_id' => $request->user()->id,
            ]);

            return response()->json([
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function rejoin(Request $request, Chat $chat): JsonResponse
    {
        $updated = $this->chatService->rejoinChat($chat, $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Ви знову в чаті',
            'data' => new ChatResource($updated),
        ]);
    }

    public function destroyGroup(Request $request, Chat $chat): JsonResponse
    {
        $this->authorize('destroyGroup', $chat);

        try {
            $this->chatService->destroyChatForEveryone($chat);

            return response()->json([
                'status' => 'success',
                'message' => 'Чат видалено',
            ]);
        } catch (HttpExceptionInterface $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);

            return response()->json([
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function sendMessage(StoreMessageRequest $request, Chat $chat): JsonResponse
    {
        $validated = $request->validated();

        $message = $this->chatService->sendMessage(
            $chat,
            $request->user(),
            $validated['message'],
            $validated['type'] ?? 'text',
            isset($validated['parent_id']) ? (int) $validated['parent_id'] : null,
            isset($validated['forwarded_from_user_id']) ? (int) $validated['forwarded_from_user_id'] : null,
        );

        $this->chatService->attachReactionMeta([$message], $request->user()->id);

        return response()->json([
            'status' => 'success',
            'message' => 'Сообщение отправлено',
            'data' => new MessageResource($message),
        ], 201);
    }

    public function sendMedia(StoreChatMediaRequest $request, Chat $chat): JsonResponse
    {
        $validated = $request->validated();

        $message = $this->chatService->sendMediaMessage(
            $chat,
            $request->user(),
            $validated['file'],
            $validated['message'] ?? null,
        );

        $this->chatService->attachReactionMeta([$message], $request->user()->id);

        return response()->json([
            'status' => 'success',
            'message' => 'Файл завантажено',
            'data' => new MessageResource($message),
        ], 201);
    }
}
