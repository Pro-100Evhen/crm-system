<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\SearchStudentNoteRecipientsRequest;
use App\Http\Requests\Student\StoreStudentNoteRequest;
use App\Http\Requests\Student\UpdateStudentNoteRequest;
use App\Models\StudentNote;
use App\Models\User;
use App\Services\StudentNoteService;
use Illuminate\Http\JsonResponse;

class StudentNoteController extends Controller
{
    public function __construct(
        private readonly StudentNoteService $service,
    ) {}

    public function index(User $student): JsonResponse
    {
        /** @var User $viewer */
        $viewer = auth()->user();
        $result = $this->service->listGroupedByType($student, $viewer);

        return response()->json([
            'status' => 'success',
            'data' => $result['grouped'],
            'meta' => [
                'active_count' => $result['active_count'],
            ],
        ]);
    }

    public function searchRecipients(SearchStudentNoteRecipientsRequest $request): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => $this->service->searchRecipients(
                $request->user(),
                (string) $request->validated('q', ''),
                $request->validated('roles'),
            ),
        ]);
    }

    public function store(StoreStudentNoteRequest $request, User $student): JsonResponse
    {
        $note = $this->service->create($student, $request->validated(), $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Нотатку створено',
            'data' => $note,
        ], 201);
    }

    public function update(
        UpdateStudentNoteRequest $request,
        User $student,
        StudentNote $note,
    ): JsonResponse {
        $updated = $this->service->update($note, $request->validated(), $request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Нотатку оновлено',
            'data' => $updated,
        ]);
    }

    public function destroy(User $student, StudentNote $note): JsonResponse
    {
        $this->service->delete($note, auth()->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Нотатку видалено',
            'data' => null,
        ]);
    }
}
