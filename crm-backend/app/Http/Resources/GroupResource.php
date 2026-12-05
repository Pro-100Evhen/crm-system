<?php

namespace App\Http\Resources;

use App\Models\Group;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Group */
class GroupResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'max_students' => $this->max_students,
            'progress' => $this->progress,
            'status' => $this->status,
            'archived_at' => $this->archived_at?->toIso8601String(),
            'students_count' => $this->students_count,
            'roster_complete' => $this->isRosterComplete(),
            'can_schedule' => $this->canScheduleLessons(),
            'teacher' => $this->whenLoaded('teacher', fn () => $this->teacher ? [
                'id' => $this->teacher->id,
                'name' => $this->teacher->name,
            ] : null),
            'teacher_id' => $this->teacher_id,
            'students' => $this->whenLoaded('students', function () {
                return $this->students->map(static fn ($student) => [
                    'id' => $student->id,
                    'name' => $student->name,
                    'email' => $student->email,
                    'grade' => $student->pivot?->grade,
                    'membership_status' => $student->pivot?->membership_status ?? 'active',
                    'monthly_fee' => $student->pivot?->monthly_fee !== null
                        ? (float) $student->pivot->monthly_fee
                        : null,
                ])->values();
            }),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
