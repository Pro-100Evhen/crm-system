<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Friendship\AcceptFriendRequestRequest;
use App\Http\Requests\Friendship\ListFriendsRequest;
use App\Http\Requests\Friendship\SendFriendRequestRequest;
use App\Http\Resources\FriendResource;
use App\Models\Friendship;
use App\Services\FriendshipService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FriendshipController extends Controller
{
    public function __construct(
        private readonly FriendshipService $friendshipService,
    ) {}

    public function index(ListFriendsRequest $request): JsonResponse
    {
        $friends = $this->friendshipService->listFriends(
            $request->user(),
            $request->validated('search'),
        );

        return response()->json([
            'status' => 'success',
            'data' => FriendResource::collection($friends),
        ]);
    }

    public function sendRequest(SendFriendRequestRequest $request): JsonResponse
    {
        $friendship = $this->friendshipService->sendRequest(
            $request->user(),
            (int) $request->validated('friend_id'),
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Заявка в друзья отправлена',
            'data' => [
                'id' => $friendship->id,
                'user_id' => $friendship->user_id,
                'friend_id' => $friendship->friend_id,
                'status' => $friendship->status,
            ],
        ], 201);
    }

    public function pending(Request $request): JsonResponse
    {
        $pending = $this->friendshipService->listPendingIncoming($request->user());

        $data = $pending->map(fn (Friendship $friendship) => [
            'id' => $friendship->id,
            'user' => new FriendResource($friendship->user),
            'created_at' => $friendship->created_at?->toIso8601String(),
        ]);

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ]);
    }

    public function discover(ListFriendsRequest $request): JsonResponse
    {
        $users = $this->friendshipService->discoverUsers(
            $request->user(),
            $request->validated('search'),
        );

        return response()->json([
            'status' => 'success',
            'data' => FriendResource::collection($users),
        ]);
    }

    public function accept(AcceptFriendRequestRequest $request): JsonResponse
    {
        $friendship = $this->friendshipService->acceptRequest(
            $request->user(),
            (int) $request->validated('user_id'),
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Заявка в друзья принята',
            'data' => [
                'id' => $friendship->id,
                'user_id' => $friendship->user_id,
                'friend_id' => $friendship->friend_id,
                'status' => $friendship->status,
            ],
        ]);
    }
}
