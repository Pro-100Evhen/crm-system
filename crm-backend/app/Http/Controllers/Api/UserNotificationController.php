<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\UserNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserNotificationController extends Controller
{
    public function __construct(
        private readonly UserNotificationService $notifications,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $limit = min(max((int) $request->query('limit', 20), 1), 50);
        $items = $this->notifications->listForUser($request->user(), $limit);

        return response()->json([
            'status' => 'success',
            'data' => $items,
        ]);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => [
                'count' => $this->notifications->unreadCount($request->user()),
            ],
        ]);
    }

    public function markAsRead(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'key' => ['required', 'string', 'max:120'],
        ]);

        $this->notifications->markAsRead($request->user(), $validated['key']);

        return response()->json([
            'status' => 'success',
            'message' => 'Сповіщення позначено прочитаним',
        ]);
    }

    public function markAllAsRead(Request $request): JsonResponse
    {
        $updated = $this->notifications->markAllAsRead($request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Усі сповіщення позначено прочитаними',
            'data' => [
                'updated' => $updated,
            ],
        ]);
    }
}
