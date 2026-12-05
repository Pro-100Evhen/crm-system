<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'status' => $this->status,
            'additional_info' => $this->additional_info,
            'social_media' => $this->social_media,
            'tuition_fee' => $this->tuition_fee,
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'groups' => $this->whenLoaded('enrolledGroups', fn () => $this->enrolledGroups->map(static fn ($group) => [
                'id' => $group->id,
                'name' => $group->name,
                'teacher_id' => $group->teacher_id,
                'status' => $group->status,
                'max_students' => $group->max_students,
                'progress' => $group->progress,
                'students_count' => $group->students_count ?? null,
                'grade' => $group->pivot?->grade,
            ])->values()),
            'payments' => $this->whenLoaded('payments'),
            'attendance_records' => $this->whenLoaded(
                'attendanceRecords',
                fn () => AttendanceRecordResource::collection($this->attendanceRecords),
            ),
        ];
    }
}
