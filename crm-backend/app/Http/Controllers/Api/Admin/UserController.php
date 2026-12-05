<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Http\Requests\Admin\UpdateUserRoleRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Spatie\Permission\Models\Role;

class UserController extends Controller
{
    public function index(): JsonResponse
    {
        $users = User::with([
            'roles',
            'groups' => fn ($query) => $query->notArchived()->withCount('students'),
        ])->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Список персоналу отримано',
            'data' => $users,
        ]);
    }

    public function store(StoreUserRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'status' => 'active',
            'specialization' => $validated['specialization'] ?? null,
            'weekly_load' => $validated['weekly_load'] ?? 0,
            'is_password_reset_required' => $validated['role'] === 'student',
        ]);

        Role::findOrCreate($validated['role'], 'web');
        $user->syncRoles([$validated['role']]);

        return response()->json([
            'status' => 'success',
            'message' => 'Користувача персоналу успішно створено',
            'data' => $user->load(['roles', 'groups' => fn ($q) => $q->notArchived()->withCount('students')]),
        ], 201);
    }

    public function update(UpdateUserRequest $request, User $user): JsonResponse
    {
        $user->update($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Дані оновлено',
            'data' => $user->load(['roles', 'groups' => fn ($q) => $q->notArchived()->withCount('students')]),
        ]);
    }

    public function updateRole(UpdateUserRoleRequest $request, User $user): JsonResponse
    {
        if (Auth::id() === $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Ви не можете змінити роль самому собі',
            ], 400);
        }

        if ($user->hasRole('admin')) {
            return response()->json([
                'status' => 'error',
                'message' => 'Ви не можете змінити роль іншому адміністратору',
            ], 403);
        }

        $role = $request->validated('role');

        Role::findOrCreate($role, 'web');
        $user->syncRoles([$role]);

        return response()->json([
            'status' => 'success',
            'message' => 'Роль користувача успішно змінена на '.$role,
            'data' => $user->load('roles'),
        ]);
    }

    public function destroy(string $id): JsonResponse
    {
        $user = User::findOrFail($id);

        if ($user->id === Auth::id()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Ви не можете видалити власний акаунт',
            ], 403);
        }

        if ($user->hasRole('admin')) {
            return response()->json([
                'status' => 'error',
                'message' => 'Ви не можете видалити іншого адміністратора',
            ], 403);
        }

        $user->delete();

        return response()->json([
            'status' => 'success',
            'data' => null,
            'message' => 'Користувача видалено',
        ]);
    }
}
