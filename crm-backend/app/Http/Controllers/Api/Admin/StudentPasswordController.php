<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\User\UpdateUserPasswordRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

class StudentPasswordController extends Controller
{
    public function updatePassword(UpdateUserPasswordRequest $request, User $user): JsonResponse
    {
        $actor = $request->user();

        $user->update([
            'password' => $request->validated('password'),
            'is_password_reset_required' => false,
        ]);

        if ($actor instanceof User && $actor->id === $user->id) {
            Auth::guard('web')->login($user->fresh());
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Пароль успішно оновлено',
        ]);
    }
}
