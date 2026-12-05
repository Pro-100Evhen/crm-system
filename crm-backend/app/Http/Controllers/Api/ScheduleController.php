<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Schedule\MarkAttendanceRequest;
use App\Http\Requests\Schedule\PreviewLessonsBulkRequest;
use App\Http\Requests\Schedule\StoreLessonRequest;
use App\Http\Requests\Schedule\StoreLessonsBulkRequest;
use App\Http\Requests\Schedule\UpdateLessonRequest;
use App\Http\Requests\Teacher\UpdateLessonMeetingUrlRequest;
use App\Http\Resources\AttendanceRecordResource;
use App\Http\Resources\LessonResource;
use App\Models\Lesson;
use App\Services\ScheduleService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ScheduleController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private readonly ScheduleService $scheduleService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Lesson::class);

        $filters = $request->only([
            'group_id',
            'group_course_id',
            'teacher_id',
            'course_id',
            'status',
            'from',
            'to',
            'lesson_date',
            'sort',
            'only_past',
            'exclude_cancelled',
        ]);
        $perPage = (int) $request->query('per_page', 25);
        $offset = $request->query('offset');

        $user = $request->user();

        if ($offset !== null && $user->hasRole('teacher')) {
            $slice = $this->scheduleService->listSlice(
                $user,
                $filters,
                $perPage > 0 ? $perPage : 3,
                (int) $offset,
            );

            return response()->json([
                'status' => 'success',
                'data' => [
                    'lessons' => LessonResource::collection($slice['items']),
                    'pagination' => [
                        'offset' => $slice['offset'],
                        'per_page' => $slice['per_page'],
                        'total' => $slice['total'],
                        'has_more_older' => $slice['has_more_older'],
                        'has_more_newer' => $slice['has_more_newer'],
                    ],
                ],
            ]);
        }

        $paginator = match (true) {
            $user->hasAnyRole(['admin', 'manager']) => $this->scheduleService->listForAdmin($filters, $perPage),
            $user->hasRole('teacher') => $this->scheduleService->listForTeacher($user, $filters, $perPage),
            $user->hasRole('student') => $this->scheduleService->listForStudent($user, $filters, $perPage),
            default => abort(403),
        };

        return response()->json([
            'status' => 'success',
            'data' => [
                'lessons' => LessonResource::collection($paginator->items()),
                'pagination' => [
                    'current_page' => $paginator->currentPage(),
                    'per_page' => $paginator->perPage(),
                    'total' => $paginator->total(),
                    'last_page' => $paginator->lastPage(),
                ],
            ],
        ]);
    }

    public function store(StoreLessonRequest $request): JsonResponse
    {
        $lesson = $this->scheduleService->createLesson($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Заняття створено',
            'data' => new LessonResource($lesson->load(['group', 'course', 'teacher'])),
        ], 201);
    }

    public function storeBulk(StoreLessonsBulkRequest $request): JsonResponse
    {
        $lessons = $this->scheduleService->createLessonsFromTemplate($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Заняття створено за шаблоном',
            'data' => LessonResource::collection($lessons),
        ], 201);
    }

    public function previewBulk(PreviewLessonsBulkRequest $request): JsonResponse
    {
        $slots = $this->scheduleService->previewLessonsFromTemplate($request->validated());
        $conflicts = count(array_filter($slots, fn (array $slot): bool => $slot['has_conflict']));

        return response()->json([
            'status' => 'success',
            'data' => [
                'slots' => $slots,
                'total' => count($slots),
                'conflicts' => $conflicts,
            ],
        ]);
    }

    public function show(Request $request, Lesson $lesson): JsonResponse
    {
        $this->authorize('view', $lesson);

        $lesson->load(['group', 'course', 'teacher', 'attendanceRecords.student']);

        return response()->json([
            'status' => 'success',
            'data' => new LessonResource($lesson),
        ]);
    }

    public function update(UpdateLessonRequest $request, Lesson $lesson): JsonResponse
    {
        $updated = $this->scheduleService->updateLesson($lesson, $request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Заняття оновлено',
            'data' => new LessonResource($updated),
        ]);
    }

    public function destroy(Lesson $lesson): JsonResponse
    {
        $this->authorize('delete', $lesson);

        $this->scheduleService->deleteLesson($lesson);

        return response()->json([
            'status' => 'success',
            'message' => 'Заняття видалено',
        ]);
    }

    public function markAttendance(MarkAttendanceRequest $request, Lesson $lesson): JsonResponse
    {
        $records = $this->scheduleService->markAttendance(
            $lesson,
            $request->validated('records'),
        );

        $lesson->load(['group', 'course', 'teacher', 'attendanceRecords.student']);

        return response()->json([
            'status' => 'success',
            'message' => 'Відвідуваність збережено',
            'data' => [
                'lesson' => new LessonResource($lesson),
                'records' => AttendanceRecordResource::collection($records),
            ],
        ]);
    }

    public function updateMeetingUrl(UpdateLessonMeetingUrlRequest $request, Lesson $lesson): JsonResponse
    {
        $url = $request->validated('meeting_url');
        $lesson->update(['meeting_url' => filled($url) ? $url : null]);

        return response()->json([
            'status' => 'success',
            'message' => 'Посилання на заняття оновлено',
            'data' => new LessonResource($lesson->fresh(['group', 'course', 'teacher'])),
        ]);
    }
}
