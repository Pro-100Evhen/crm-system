<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\StoreStudentRequest;
use App\Http\Requests\Student\UpdateStudentRequest;
use App\Http\Resources\StudentResource;
use App\Models\User;
use App\Services\StudentAccessService;
use App\Services\StudentNoteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class StudentController extends Controller
{
    public function __construct(
        private readonly StudentAccessService $studentAccessService,
        private readonly StudentNoteService $studentNoteService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $query = User::students()->with(['enrolledGroups' => function ($q) {
            $q->select([
                'groups.id',
                'groups.name',
                'groups.teacher_id',
                'groups.status',
                'groups.max_students',
                'groups.progress',
            ])->withCount('students');
        }]);

        if ($user->hasRole('teacher') && ! $user->hasAnyRole(['admin', 'manager'])) {
            $query->whereHas('enrolledGroups', function ($q) use ($user) {
                $q->where('teacher_id', $user->id);
            });
        }

        $students = $query->orderBy('name', 'asc')->get();
        $counts = $this->studentNoteService->activeCountsForStudents(
            $students->pluck('id')->all(),
            $user,
        );

        $data = $students->map(function (User $student) use ($counts) {
            return array_merge(
                (new StudentResource($student))->resolve(),
                ['active_notes_count' => (int) ($counts[$student->id] ?? 0)],
            );
        })->values();

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ]);
    }

    public function store(StoreStudentRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $student = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'] ?? $this->generatePlaceholderEmail(),
            'password' => $validated['password'] ?? Str::random(32),
            'phone' => $validated['phone'] ?? null,
            'status' => $validated['status'],
            'additional_info' => $validated['additional_info'] ?? null,
            'is_password_reset_required' => true,
        ]);

        $student->assignRole('student');

        return response()->json([
            'status' => 'success',
            'message' => 'Студент успешно создан',
            'data' => new StudentResource($student),
        ], 201);
    }

    public function show(Request $request, User $student): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $this->studentAccessService->canUserManageStudent($user, $student)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Доступ запрещен',
            ], 403);
        }

        $student->load([
            'enrolledGroups' => fn ($q) => $q->withCount('students'),
            'payments',
            'attendanceRecords' => fn ($q) => $q->with('lesson'),
        ]);

        return response()->json([
            'status' => 'success',
            'data' => new StudentResource($student),
        ]);
    }

    public function update(UpdateStudentRequest $request, User $student): JsonResponse
    {
        $student->update($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Данные студента обновлены',
            'data' => new StudentResource($student),
        ]);
    }

    public function resetPassword(Request $request, User $student): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $this->studentAccessService->canUserManageStudent($user, $student)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Доступ заборонено',
            ], 403);
        }

        $student->update(['is_password_reset_required' => true]);

        return response()->json([
            'status' => 'success',
            'message' => 'Пароль студента скинуто',
        ]);
    }

    public function destroy(Request $request, User $student): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->hasRole('admin')) {
            return response()->json([
                'status' => 'error',
                'message' => 'Только администратор может удалять записи',
            ], 403);
        }

        $student->delete();

        return response()->json([
            'status' => 'success',
            'data' => null,
            'message' => 'Студент удален',
        ]);
    }

    private function generatePlaceholderEmail(): string
    {
        do {
            $email = 'student-'.Str::lower(Str::random(12)).'@no-email.local';
        } while (User::where('email', $email)->exists());

        return $email;
    }
}
