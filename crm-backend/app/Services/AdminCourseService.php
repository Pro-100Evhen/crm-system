<?php

namespace App\Services;

use App\Models\Course;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdminCourseService
{
    public function __construct(
        private readonly AdminGroupCourseService $adminGroupCourseService,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): Course
    {
        return DB::transaction(function () use ($data) {
            $course = Course::query()->create([
                'name' => $data['name'],
                'category' => $data['category'],
                'level' => $data['level'],
                'code' => $data['code'] ?? null,
                'description' => $data['description'] ?? null,
                'color' => $data['color'] ?? null,
                'teacher_id' => $data['teacher_id'] ?? null,
            ]);

            $groupIds = $data['group_ids'] ?? [];

            if ($groupIds !== []) {
                $this->adminGroupCourseService->attachGroupsToCourse($course->id, $groupIds);
            }

            return $course->fresh()->load([
                'teacher:id,name',
                'groupCourses' => fn ($query) => $query->withCount('lessons')->with('group:id,name'),
            ]);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Course $course, array $data): Course
    {
        $payload = [];

        foreach (['name', 'category', 'level', 'code', 'description', 'color', 'teacher_id'] as $field) {
            if (array_key_exists($field, $data)) {
                $payload[$field] = $data[$field];
            }
        }

        if ($payload !== []) {
            $course->update($payload);
        }

        if (array_key_exists('group_ids', $data)) {
            $this->adminGroupCourseService->syncGroupsToCourse(
                $course->id,
                is_array($data['group_ids']) ? $data['group_ids'] : [],
            );
        }

        return $course->fresh()->load([
            'teacher:id,name',
            'groupCourses' => fn ($query) => $query->withCount('lessons')->with('group:id,name'),
        ]);
    }

    public function delete(Course $course): void
    {
        if ($course->hasBlockingActiveLessons()) {
            throw ValidationException::withMessages([
                'course' => ['Неможливо видалити курс: він використовується в заняттях.'],
            ]);
        }

        DB::transaction(function () use ($course): void {
            $course->lessons()->delete();
            $course->groupCourses()->delete();
            $course->delete();
        });
    }

    /**
     * @return array{
     *     templates_total: int,
     *     group_courses_active: int,
     *     group_courses_archived: int,
     *     ready_for_archive: int,
     *     with_groups: int
     * }
     */
    public function statistics(): array
    {
        $groupCourseStats = $this->adminGroupCourseService->statistics();

        return [
            ...$groupCourseStats,
            'with_groups' => Course::query()
                ->whereHas('groupCourses', fn ($query) => $query->notArchived())
                ->count(),
        ];
    }
}
