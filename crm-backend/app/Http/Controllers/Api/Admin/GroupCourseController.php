<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreAdminGroupCourseRequest;
use App\Http\Requests\Admin\UpdateAdminGroupCourseRequest;
use App\Http\Resources\GroupCourseResource;
use App\Models\GroupCourse;
use App\Services\AdminGroupCourseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GroupCourseController extends Controller
{
    public function __construct(
        private readonly AdminGroupCourseService $adminGroupCourseService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $archived = $request->boolean('archived');
        $groupId = $request->query('group_id');
        $courseId = $request->query('course_id');
        $search = trim((string) $request->query('search', ''));

        $groupCourses = GroupCourse::query()
            ->with(['group', 'course'])
            ->withCount('lessons')
            ->when(
                $archived,
                fn ($query) => $query->archived(),
                fn ($query) => $query->notArchived(),
            )
            ->when($groupId !== null && $groupId !== '', fn ($query) => $query->where('group_id', (int) $groupId))
            ->when($courseId !== null && $courseId !== '', fn ($query) => $query->where('course_id', (int) $courseId))
            ->when($search !== '', function ($query) use ($search): void {
                $query->whereHas('course', function ($inner) use ($search): void {
                    $inner->where('name', 'like', "%{$search}%")
                        ->orWhere('code', 'like', "%{$search}%");
                })->orWhereHas('group', function ($inner) use ($search): void {
                    $inner->where('name', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'status' => 'success',
            'message' => $archived
                ? 'Архів курсів груп отримано'
                : 'Список курсів груп отримано',
            'data' => GroupCourseResource::collection($groupCourses),
        ]);
    }

    public function store(StoreAdminGroupCourseRequest $request): JsonResponse
    {
        $groupCourse = $this->adminGroupCourseService->create($request->validated());
        $groupCourse->load(['group', 'course'])->loadCount('lessons');

        return response()->json([
            'status' => 'success',
            'message' => 'Курс привʼязано до групи',
            'data' => new GroupCourseResource($groupCourse),
        ], 201);
    }

    public function show(GroupCourse $groupCourse): JsonResponse
    {
        $groupCourse->load(['group', 'course'])->loadCount('lessons');

        return response()->json([
            'status' => 'success',
            'data' => new GroupCourseResource($groupCourse),
        ]);
    }

    public function update(UpdateAdminGroupCourseRequest $request, GroupCourse $groupCourse): JsonResponse
    {
        $updated = $this->adminGroupCourseService->update($groupCourse, $request->validated());
        $updated->loadCount('lessons');

        return response()->json([
            'status' => 'success',
            'message' => 'Курс групи оновлено',
            'data' => new GroupCourseResource($updated),
        ]);
    }

    public function archive(GroupCourse $groupCourse): JsonResponse
    {
        $archived = $this->adminGroupCourseService->archive($groupCourse);
        $archived->loadCount('lessons');

        return response()->json([
            'status' => 'success',
            'message' => 'Курс групи перенесено в архів',
            'data' => new GroupCourseResource($archived),
        ]);
    }

    public function restore(GroupCourse $groupCourse): JsonResponse
    {
        $restored = $this->adminGroupCourseService->restore($groupCourse);
        $restored->loadCount('lessons');

        return response()->json([
            'status' => 'success',
            'message' => 'Курс групи відновлено з архіву',
            'data' => new GroupCourseResource($restored),
        ]);
    }

    public function destroy(GroupCourse $groupCourse): JsonResponse
    {
        $this->adminGroupCourseService->delete($groupCourse);

        return response()->json([
            'status' => 'success',
            'message' => 'Привʼязку курсу до групи видалено',
            'data' => null,
        ]);
    }
}
