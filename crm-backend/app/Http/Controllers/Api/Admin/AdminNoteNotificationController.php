<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminNoteNotificationResource;
use App\Models\AdminNoteNotification;
use App\Services\AdminNoteNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminNoteNotificationController extends Controller
{
    public function __construct(
        private readonly AdminNoteNotificationService $notifications,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $limit = min(max((int) $request->query('limit', 20), 1), 50);
        $items = $this->notifications->listForUser($request->user(), $limit);

        return response()->json([
            'status' => 'success',
            'data' => AdminNoteNotificationResource::collection($items),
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

    public function markAsRead(Request $request, AdminNoteNotification $adminNoteNotification): JsonResponse
    {
        $this->notifications->markAsRead($adminNoteNotification, $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Сповіщення прочитано.',
            'data' => new AdminNoteNotificationResource(
                $adminNoteNotification->fresh(['note.creator:id,name', 'note.taggedAdmins:id,name']),
            ),
        ]);
    }

    public function markAllAsRead(Request $request): JsonResponse
    {
        $updated = $this->notifications->markAllAsRead($request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Усі сповіщення позначено прочитаними.',
            'data' => [
                'updated' => $updated,
            ],
        ]);
    }
}
