<?php

namespace App\Http\Resources;

use App\Models\GroupCourse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin GroupCourse */
class GroupCourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'group_id' => $this->group_id,
            'course_id' => $this->course_id,
            'starts_on' => $this->starts_on?->toDateString(),
            'ends_on' => $this->ends_on?->toDateString(),
            'archived_at' => $this->archived_at?->toIso8601String(),
            'completion_status' => $this->completionStatus(),
            'is_ready_for_archive' => $this->isReadyForArchive(),
            'has_cancelled_lessons' => $this->hasCancelledLessons(),
            'lessons_count' => $this->whenCounted('lessons'),
            'group' => $this->whenLoaded('group', fn () => [
                'id' => $this->group->id,
                'name' => $this->group->name,
                'teacher_id' => $this->group->teacher_id,
            ]),
            'course' => $this->whenLoaded('course', fn () => [
                'id' => $this->course->id,
                'name' => $this->course->name,
                'code' => $this->course->code,
                'color' => $this->course->color,
                'category' => $this->course->category,
                'level' => $this->course->level,
            ]),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
