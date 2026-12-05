<?php

namespace App\Http\Resources;

use App\Models\Course;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Course */
class CourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'category' => $this->category,
            'level' => $this->level,
            'code' => $this->code,
            'description' => $this->description,
            'color' => $this->color,
            'teacher_id' => $this->teacher_id,
            'teacher' => $this->when(
                $this->relationLoaded('teacher') && $this->teacher !== null,
                fn () => [
                    'id' => $this->teacher->id,
                    'name' => $this->teacher->name,
                ],
            ),
            'archived_at' => $this->archived_at?->toIso8601String(),
            'lessons_count' => $this->whenCounted('lessons'),
            'can_delete' => ! (bool) (
                $this->has_blocking_active_lessons ?? $this->resource->hasBlockingActiveLessons()
            ),
            'groups' => $this->when(
                $this->relationLoaded('groupCourses'),
                fn () => $this->groupCourses
                    ->filter(fn ($groupCourse) => $groupCourse->archived_at === null)
                    ->map(fn ($groupCourse) => [
                        'id' => $groupCourse->group?->id,
                        'name' => $groupCourse->group?->name,
                        'lessons_count' => $groupCourse->lessons_count ?? null,
                    ])
                    ->filter(fn (array $group) => $group['id'] !== null)
                    ->values(),
            ),
            'groups_count' => $this->when(
                isset($this->groups_count) || $this->relationLoaded('groupCourses'),
                fn () => isset($this->groups_count)
                    ? (int) $this->groups_count
                    : $this->groupCourses->count(),
            ),
            'group_courses' => GroupCourseResource::collection(
                $this->whenLoaded('groupCourses'),
            ),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
