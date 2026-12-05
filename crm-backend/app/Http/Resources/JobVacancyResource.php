<?php

namespace App\Http\Resources;

use App\Models\JobVacancy;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin JobVacancy */
class JobVacancyResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'requirements' => $this->requirements,
            'is_published' => $this->when(isset($this->is_published), (bool) $this->is_published),
            'applications_count' => $this->when(isset($this->applications_count), $this->applications_count),
            'pending_applications_count' => $this->when(
                isset($this->pending_applications_count),
                $this->pending_applications_count,
            ),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
