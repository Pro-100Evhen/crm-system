<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LessonResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $effectiveStatus = $this->resource->resolveEffectiveStatus();

        return [
            'id' => $this->id,
            'group_id' => $this->group_id,
            'course_id' => $this->course_id,
            'group_course_id' => $this->group_course_id,
            'lesson_number' => $this->lesson_number,
            'teacher_id' => $this->teacher_id,
            'start_time' => $this->start_time?->toIso8601String(),
            'end_time' => $this->end_time?->toIso8601String(),
            'status' => $effectiveStatus,
            'cancelled' => $this->resource->isCancelled(),
            'meeting_url' => $this->meeting_url,
            'group' => $this->whenLoaded('group', fn () => [
                'id' => $this->group->id,
                'name' => $this->group->name,
                'teacher_id' => $this->group->teacher_id,
                'default_lesson_url' => $this->group->default_lesson_url,
            ]),
            'course' => $this->whenLoaded('course', fn () => [
                'id' => $this->course->id,
                'name' => $this->course->name,
                'code' => $this->course->code,
                'color' => $this->course->color,
            ]),
            'teacher' => $this->whenLoaded('teacher', fn () => $this->teacher ? [
                'id' => $this->teacher->id,
                'name' => $this->teacher->name,
                'email' => $this->teacher->email,
            ] : null),
            'attendance_records' => $this->whenLoaded(
                'attendanceRecords',
                fn () => AttendanceRecordResource::collection($this->attendanceRecords),
            ),
            'attendance_journal' => $this->when(
                $this->relationLoaded('attendanceRecords') && $this->relationLoaded('group'),
                function () {
                    $filled = $this->attendanceRecords->count();
                    $expected = (int) ($this->group->active_students_count ?? 0);
                    if ($expected === 0 && $this->group->relationLoaded('activeStudents')) {
                        $expected = $this->group->activeStudents->count();
                    }

                    return [
                        'filled' => $filled,
                        'expected' => $expected,
                        'is_complete' => $expected > 0 && $filled >= $expected,
                    ];
                },
            ),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
