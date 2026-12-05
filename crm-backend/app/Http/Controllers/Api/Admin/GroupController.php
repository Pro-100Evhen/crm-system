<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreAdminGroupRequest;
use App\Http\Requests\Admin\UpdateAdminGroupRequest;
use App\Http\Resources\GroupResource;
use App\Models\Group;
use App\Services\AdminGroupService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GroupController extends Controller
{
    public function __construct(
        private readonly AdminGroupService $adminGroupService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $archived = $request->boolean('archived');

        $groups = Group::query()
            ->with(['teacher:id,name'])
            ->withCount(['activeStudents as students_count'])
            ->when(
                $archived,
                fn ($query) => $query->archived(),
                fn ($query) => $query->notArchived(),
            )
            ->orderByDesc($archived ? 'archived_at' : 'updated_at')
            ->get();

        return response()->json([
            'status' => 'success',
            'message' => $archived
                ? 'Архів груп отримано'
                : 'Список груп отримано',
            'data' => GroupResource::collection($groups),
        ]);
    }

    public function store(StoreAdminGroupRequest $request): JsonResponse
    {
        $group = $this->adminGroupService->create($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Групу створено',
            'data' => new GroupResource($group),
        ], 201);
    }

    public function show(Group $group): JsonResponse
    {
        $group->load(['teacher:id,name']);
        $group->loadCount(['activeStudents as students_count']);
        $group->setRelation('students', $group->activeStudents()->orderBy('users.name')->get());

        return response()->json([
            'status' => 'success',
            'data' => new GroupResource($group),
        ]);
    }

    public function update(UpdateAdminGroupRequest $request, Group $group): JsonResponse
    {
        $updated = $this->adminGroupService->update($group, $request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Групу оновлено',
            'data' => new GroupResource($updated),
        ]);
    }

    public function restore(Group $group): JsonResponse
    {
        if ($group->archived_at === null) {
            return response()->json([
                'status' => 'error',
                'message' => 'Група не в архіві',
            ], 422);
        }

        $group->restoreFromArchive();

        return response()->json([
            'status' => 'success',
            'message' => 'Групу відновлено з архіву',
            'data' => $group->load(['teacher:id,name'])->loadCount('students'),
        ]);
    }

    public function archive(Group $group): JsonResponse
    {
        if ($group->isArchived()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Група вже в архіві',
            ], 422);
        }

        $group->moveToArchive();

        return response()->json([
            'status' => 'success',
            'message' => 'Групу перенесено в архів',
            'data' => $group->load(['teacher:id,name'])->loadCount('students'),
        ]);
    }

    public function destroy(Group $group): JsonResponse
    {
        $group->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Групу видалено',
            'data' => null,
        ]);
    }
}
