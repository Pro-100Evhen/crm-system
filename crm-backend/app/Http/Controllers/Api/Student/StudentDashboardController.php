<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Profile\UpdateProfileAvatarRequest;
use App\Http\Requests\Student\UpdateStudentDashboardProfileRequest;
use App\Models\User;
use App\Services\ProfileService;
use App\Services\StudentLifecycleService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StudentDashboardController extends Controller
{
    public function __construct(
        private readonly StudentLifecycleService $service,
        private readonly ProfileService $profileService,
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

    public function updateProfile(UpdateStudentDashboardProfileRequest $request, int $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        try {
            $student = $this->service->updateStudentSelfProfile($user, $id, $request->validated());

            return response()->json([
                'status' => 'success',
                'message' => 'Ваш профіль успішно оновлено',
                'data' => $student,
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

    public function updateAvatar(UpdateProfileAvatarRequest $request, int $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        try {
            $student = $this->service->assertStudentSelf($user, $id);
            $student = $this->profileService->uploadAvatar($student, $request->file('avatar'));

            return response()->json([
                'status' => 'success',
                'message' => 'Аватар оновлено',
                'data' => $student,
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

    public function destroyAvatar(Request $request, int $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        try {
            $student = $this->service->assertStudentSelf($user, $id);
            $student = $this->profileService->removeAvatar($student);

            return response()->json([
                'status' => 'success',
                'message' => 'Аватар видалено',
                'data' => $student,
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
