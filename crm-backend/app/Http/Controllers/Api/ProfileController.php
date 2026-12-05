<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Profile\UpdatePasswordRequest;
use App\Http\Requests\Profile\UpdateProfileAvatarRequest;
use App\Http\Requests\Profile\UpdateProfileRequest;
use App\Services\ProfileService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

class ProfileController extends Controller
{
    public function __construct(
        private readonly ProfileService $profileService,
    ) {}

    public function show(Request $request): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => $request->user()->load('roles'),
        ]);
    }

    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $user = $this->profileService->update($request->user(), $request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Ваш профіль успішно оновлено',
            'data' => $user,
        ]);
    }

    public function updateAvatar(UpdateProfileAvatarRequest $request): JsonResponse
    {
        $user = $this->profileService->uploadAvatar(
            $request->user(),
            $request->file('avatar'),
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Аватар оновлено',
            'data' => $user,
        ]);
    }

    public function destroyAvatar(Request $request): JsonResponse
    {
        $user = $this->profileService->removeAvatar($request->user());

        return response()->json([
            'status' => 'success',
            'message' => 'Аватар видалено',
            'data' => $user,
        ]);
    }

    public function updatePassword(UpdatePasswordRequest $request): JsonResponse
    {
        $user = $request->user();
        $user->update([
            'password' => Hash::make($request->validated('password')),
        ]);

        Auth::guard('web')->login($user->fresh());

        return response()->json([
            'status' => 'success',
            'message' => 'Пароль успішно оновлено',
        ]);
    }
}
