<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Chat\StoreClassChatTopicRequest;
use App\Http\Requests\Chat\UpdateClassChatMemberRoleRequest;
use App\Http\Requests\Chat\UpdateClassChatTopicRequest;
use App\Http\Requests\Chat\UpdateStaffParticipationRequest;
use App\Http\Resources\ChatResource;
use App\Models\Chat;
use App\Models\Group;
use App\Models\User;
use App\Services\Chat\GroupChatProvisioningService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClassChatController extends Controller
{
    public function __construct(
        private readonly GroupChatProvisioningService $provisioning,
    ) {}

    public function searchGroups(Request $request): JsonResponse
    {
        $search = $request->query('q');
        $groups = $this->provisioning->searchGroupsForChat(
            $request->user(),
            is_string($search) ? $search : null,
        );

        return response()->json([
            'status' => 'success',
            'data' => $groups->map(fn (Group $group) => [
                'id' => $group->id,
                'name' => $group->name,
                'teacher' => $group->teacher ? [
                    'id' => $group->teacher->id,
                    'name' => $group->teacher->name,
                ] : null,
                'has_class_chat' => Chat::query()
                    ->where('group_id', $group->id)
                    ->where('kind', \App\Support\ChatKinds::CLASS_ROOM)
                    ->whereNull('parent_chat_id')
                    ->exists(),
            ]),
        ]);
    }

    public function storeForGroup(Request $request, Group $group): JsonResponse
    {
        $classChat = $this->provisioning->ensureClassChat($group, $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Чат групи створено',
            'data' => $this->chatResourceForUser($request->user(), $classChat),
        ], 201);
    }

    public function topics(Request $request, Chat $chat): JsonResponse
    {
        abort_unless($chat->isClassChat(), 404);

        $topics = $this->provisioning->listTopicsForUser($chat, $request->user());

        return response()->json([
            'status' => 'success',
            'data' => ChatResource::collection($topics),
        ]);
    }

    public function storeTopic(StoreClassChatTopicRequest $request, Chat $chat): JsonResponse
    {
        $validated = $request->validated();

        $topic = $this->provisioning->createTopic(
            $chat,
            $request->user(),
            $validated['title'],
            $validated['slug'] ?? null,
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Топік створено',
            'data' => new ChatResource($topic),
        ], 201);
    }

    public function updateTopic(UpdateClassChatTopicRequest $request, Chat $topic): JsonResponse
    {
        $validated = $request->validated();

        $updated = $this->provisioning->updateTopic(
            $topic,
            $request->user(),
            $validated['title'],
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Топік перейменовано',
            'data' => new ChatResource($updated),
        ]);
    }

    public function destroyTopic(Request $request, Chat $topic): JsonResponse
    {
        $this->provisioning->deleteTopic($topic, $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Топік видалено',
        ]);
    }

    public function updateMemberRole(
        UpdateClassChatMemberRoleRequest $request,
        Chat $chat,
        User $member,
    ): JsonResponse {
        $validated = $request->validated();

        $this->provisioning->updateMemberRole(
            $chat,
            $request->user(),
            $member,
            $validated['role'],
        );

        $updated = $chat->load([
            'latestMessage.user',
            'visibleUsers',
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Роль оновлено',
            'data' => new ChatResource($updated),
        ]);
    }

    public function updateStaffParticipation(
        UpdateStaffParticipationRequest $request,
        Chat $chat,
    ): JsonResponse {
        abort_unless($chat->isClassChat(), 404);

        $topics = $this->provisioning->setStaffParticipation(
            $chat,
            $request->user(),
            $request->boolean('participate'),
        );

        return response()->json([
            'status' => 'success',
            'message' => $request->boolean('participate')
                ? 'Ви увійшли в чат як учасник'
                : 'Увімкнено режим перегляду',
            'data' => [
                'participate' => $request->boolean('participate'),
                'topics' => ChatResource::collection($topics),
            ],
        ]);
    }

    private function chatResourceForUser(User $user, Chat $chat): ChatResource
    {
        $forResource = $user->chats()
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
            ->with([
                'latestMessage.user',
                'visibleUsers',
                'topics.latestMessage.user',
                'group',
            ])
            ->first();

        return new ChatResource($forResource ?? $chat->load(['topics', 'group', 'visibleUsers']));
    }
}
