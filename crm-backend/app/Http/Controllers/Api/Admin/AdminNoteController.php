<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SearchAdminNoteRecipientsRequest;
use App\Http\Requests\Admin\StoreAdminNoteRequest;
use App\Http\Requests\Admin\UpdateAdminNoteRequest;
use App\Http\Resources\AdminNoteResource;
use App\Models\AdminNote;
use App\Services\AdminNoteService;
use App\Support\RoleAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminNoteController extends Controller
{
    public function __construct(
        private readonly AdminNoteService $notes,
    ) {}

    public function index(Request $request): JsonResponse
    {
        if (! RoleAccess::canAccessAdminNotes($request->user())) {
            abort(403, 'Доступ заборонено');
        }

        $filters = [
            'search' => $request->query('search'),
            'type' => $request->query('type'),
            'scope' => $request->query('scope', 'all'),
            'pinned_only' => filter_var($request->query('pinned_only'), FILTER_VALIDATE_BOOLEAN),
        ];

        $paginator = $this->notes->paginate($filters, $request->user());

        return response()->json([
            'status' => 'success',
            'data' => AdminNoteResource::collection($paginator)->response()->getData(true),
        ]);
    }

    public function pinned(Request $request): JsonResponse
    {
        $limit = min(max((int) $request->query('limit', 5), 1), 10);
        $notes = $this->notes->pinnedPreview($limit);

        return response()->json([
            'status' => 'success',
            'data' => AdminNoteResource::collection($notes),
        ]);
    }

    public function count(Request $request): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => [
                'count' => $this->notes->totalCount($request->user()),
            ],
        ]);
    }

    public function searchRecipients(SearchAdminNoteRecipientsRequest $request): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => $this->notes->searchRecipients(
                $request->user(),
                (string) $request->validated('q', ''),
                $request->validated('roles'),
            ),
        ]);
    }

    public function store(StoreAdminNoteRequest $request): JsonResponse
    {
        $note = $this->notes->create($request->validated(), $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Нотатку створено.',
            'data' => new AdminNoteResource($note),
        ], 201);
    }

    public function show(Request $request, AdminNote $adminNote): JsonResponse
    {
        if (! RoleAccess::canAccessAdminNotes($request->user())) {
            abort(403, 'Доступ заборонено');
        }

        $adminNote->load(['creator:id,name', 'taggedAdmins:id,name']);

        return response()->json([
            'status' => 'success',
            'data' => new AdminNoteResource($adminNote),
        ]);
    }

    public function update(UpdateAdminNoteRequest $request, AdminNote $adminNote): JsonResponse
    {
        $note = $this->notes->update($adminNote, $request->validated(), $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Нотатку оновлено.',
            'data' => new AdminNoteResource($note),
        ]);
    }

    public function destroy(Request $request, AdminNote $adminNote): JsonResponse
    {
        if (! RoleAccess::canAccessAdminNotes($request->user())) {
            abort(403, 'Доступ заборонено');
        }

        $this->notes->delete($adminNote, $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Нотатку видалено.',
        ]);
    }
}
