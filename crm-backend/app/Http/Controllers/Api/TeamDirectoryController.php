<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\TeamDirectoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TeamDirectoryController extends Controller
{
    public function __construct(
        private readonly TeamDirectoryService $teamDirectoryService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'role' => ['nullable', 'string', Rule::in(['admin', 'teacher', 'manager'])],
            'presence' => ['nullable', 'string', Rule::in(User::PRESENCE_STATUSES)],
            'online' => ['nullable', 'string', Rule::in(['online', 'offline'])],
        ]);

        $payload = $this->teamDirectoryService->list(
            $validated['search'] ?? null,
            $validated['role'] ?? null,
            $validated['presence'] ?? null,
            $validated['online'] ?? null,
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Каталог активних користувачів',
            'data' => $payload,
        ]);
    }
}
