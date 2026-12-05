<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreAdminCourseRequest;
use App\Http\Requests\Admin\UpdateAdminCourseRequest;
use App\Http\Resources\CourseResource;
use App\Models\Course;
use App\Services\AdminCourseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CourseController extends Controller
{
    private const SORTABLE = ['name', 'created_at', 'updated_at'];

    public function __construct(
        private readonly AdminCourseService $adminCourseService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $sort = (string) $request->query('sort', 'name');
        $direction = strtolower((string) $request->query('direction', 'asc')) === 'desc' ? 'desc' : 'asc';

        if (! in_array($sort, self::SORTABLE, true)) {
            $sort = 'name';
        }

        $courses = Course::query()
            ->withCount(['lessons', 'groupCourses'])
            ->withExists([
                'groupCourses as has_blocking_active_lessons' => fn ($query) => $query
                    ->notArchived()
                    ->whereHas('lessons', fn ($lessonQuery) => $lessonQuery
                        ->where('status', '!=', \App\Models\Lesson::STATUS_CANCELLED)
                        ->where('is_closed', false)),
            ])
            ->with([
                'teacher:id,name',
                'groupCourses' => fn ($query) => $query->withCount('lessons')->with('group:id,name'),
            ])
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($inner) use ($search) {
                    $inner->where('name', 'like', "%{$search}%")
                        ->orWhere('code', 'like', "%{$search}%")
                        ->orWhere('category', 'like', "%{$search}%")
                        ->orWhere('level', 'like', "%{$search}%");
                });
            })
            ->orderBy($sort, $direction)
            ->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Список шаблонів курсів отримано',
            'data' => CourseResource::collection($courses),
        ]);
    }

    public function statistics(): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => $this->adminCourseService->statistics(),
        ]);
    }

    public function store(StoreAdminCourseRequest $request): JsonResponse
    {
        $course = $this->adminCourseService->create($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Курс створено',
            'data' => new CourseResource($course),
        ], 201);
    }

    public function show(Course $course): JsonResponse
    {
        $course->loadCount('lessons');
        $course->loadExists([
            'groupCourses as has_blocking_active_lessons' => fn ($query) => $query
                ->notArchived()
                ->whereHas('lessons', fn ($lessonQuery) => $lessonQuery
                    ->where('status', '!=', \App\Models\Lesson::STATUS_CANCELLED)
                    ->where('is_closed', false)),
        ]);
        $course->load([
            'teacher:id,name',
            'groupCourses.group',
            'groupCourses' => fn ($query) => $query->withCount('lessons'),
        ]);
        $course->setAttribute('groups_count', $course->groupsCount());

        return response()->json([
            'status' => 'success',
            'data' => new CourseResource($course),
        ]);
    }

    public function update(UpdateAdminCourseRequest $request, Course $course): JsonResponse
    {
        $updated = $this->adminCourseService->update($course, $request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Курс оновлено',
            'data' => new CourseResource($updated),
        ]);
    }

    public function destroy(Course $course): JsonResponse
    {
        $this->adminCourseService->delete($course);

        return response()->json([
            'status' => 'success',
            'message' => 'Курс видалено',
            'data' => null,
        ]);
    }
}
