<?php

namespace App\Http\Controllers\Api\Teacher;

use App\Http\Controllers\Controller;
use App\Http\Requests\Teacher\UpdateGradeRequest;
use App\Http\Requests\Teacher\UpdateGroupRequest;
use App\Models\Group;
use App\Models\User;
use App\Services\StudentNoteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class GroupController extends Controller
{
    public function __construct(
        private readonly StudentNoteService $studentNoteService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        /** @var User $teacher */
        $teacher = $request->user();

        $groups = $teacher->groups()
            ->notArchived()
            ->withCount('students')
            ->with('students')
            ->latest()
            ->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Список ваших груп та студентів отримано',
            'data' => $this->appendStudentNoteCounts($groups, $teacher),
        ]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        /** @var User $teacher */
        $teacher = $request->user();

        $group = $teacher->groups()
            ->notArchived()
            ->withCount('students')
            ->with('students')
            ->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'data' => $this->appendStudentNoteCounts(collect([$group]), $teacher)->first(),
        ]);
    }

    public function update(UpdateGroupRequest $request, string $id): JsonResponse
    {
        $group = $request->user()->groups()->notArchived()->findOrFail($id);

        $payload = $request->validated();
        if (array_key_exists('default_lesson_url', $payload) && $payload['default_lesson_url'] === '') {
            $payload['default_lesson_url'] = null;
        }

        $group->update($payload);

        return response()->json([
            'status' => 'success',
            'message' => 'Дані групи оновлено',
            'data' => $group->loadCount('students'),
        ]);
    }

    public function updateGrade(UpdateGradeRequest $request, string $group, User $student): JsonResponse
    {
        $validated = $request->validated();

        $groupModel = $request->user()->groups()->notArchived()->findOrFail($group);

        $studentInGroup = $groupModel->students()
            ->where('users.id', $student->id)
            ->exists();

        if (! $studentInGroup) {
            return response()->json([
                'status' => 'error',
                'message' => 'Студент не належить до цієї групи',
            ], 404);
        }

        $groupModel->students()->updateExistingPivot($student->id, [
            'grade' => $validated['grade'],
        ]);

        return response()->json([
            'status' => 'success',
            'data' => [
                'group_id' => (int) $group,
                'student_id' => $student->id,
                'grade' => (int) $validated['grade'],
            ],
            'message' => 'Оцінку студента оновлено',
        ]);
    }

    /**
     * @param  Collection<int, Group>  $groups
     * @return Collection<int, Group>
     */
    private function appendStudentNoteCounts(Collection $groups, User $viewer): Collection
    {
        $studentIds = $groups
            ->flatMap(fn (Group $group) => $group->students->pluck('id'))
            ->unique()
            ->values()
            ->all();

        $counts = $this->studentNoteService->activeCountsForStudents($studentIds, $viewer);

        return $groups->map(function (Group $group) use ($counts) {
            $group->setRelation(
                'students',
                $group->students->map(function (User $student) use ($counts) {
                    $student->setAttribute('active_notes_count', (int) ($counts[$student->id] ?? 0));

                    return $student;
                }),
            );

            return $group;
        });
    }
}
