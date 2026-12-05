<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\UpdateStudentLifecycleRequest;
use App\Http\Resources\StudentResource;
use App\Models\User;
use App\Services\StudentLifecycleService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StudentLifecycleController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private readonly StudentLifecycleService $service,
    ) {}

    public function show(Request $request, int $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        try {
            $data = $this->service->getStudentLifecycle($id, $user);

            return response()->json([
                'status' => 'success',
                'data' => $data,
            ]);
        } catch (ModelNotFoundException) {
            return response()->json([
                'status' => 'error',
                'message' => 'Студента не знайдено',
            ], 404);
        } catch (AuthorizationException) {
            return response()->json([
                'status' => 'error',
                'message' => 'Доступ заборонено',
            ], 403);
        }
    }

    public function update(int $id, UpdateStudentLifecycleRequest $request): JsonResponse
    {
        try {
            $student = User::students()->findOrFail($id);
            $this->authorize('updateStudent', $student);
            $updated = $this->service->patchStudent($student, $request->validated());

            return response()->json([
                'status' => 'success',
                'message' => 'Життєвий цикл студента оновлено',
                'data' => new StudentResource($updated),
            ]);
        } catch (ModelNotFoundException) {
            return response()->json([
                'status' => 'error',
                'message' => 'Студента не знайдено',
            ], 404);
        } catch (AuthorizationException) {
            return response()->json([
                'status' => 'error',
                'message' => 'Доступ заборонено',
            ], 403);
        }
    }
}
