<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\GroupCourseResource;
use App\Models\GroupCourse;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GroupCourseController extends Controller
{
    /**
     * Список курсів груп для розкладу (обовʼязковий вибір перед додаванням занять).
     */
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $archived = $request->boolean('archived');
        $groupId = $request->query('group_id');

        $query = GroupCourse::query()
            ->with(['group', 'course'])
            ->withCount('lessons')
            ->when(
                $archived,
                fn ($q) => $q->archived(),
                fn ($q) => $q->notArchived(),
            )
            ->when($groupId !== null && $groupId !== '', fn ($q) => $q->where('group_id', (int) $groupId));

        if ($user->hasRole('teacher') && ! $user->hasRole('admin')) {
            $query->whereHas('group', fn ($q) => $q->where('teacher_id', $user->id));
        }

        $groupCourses = $query->orderByDesc('created_at')->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Список курсів груп для розкладу',
            'data' => GroupCourseResource::collection($groupCourses),
        ]);
    }
}
