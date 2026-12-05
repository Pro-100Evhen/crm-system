<?php

namespace App\Services;

use App\Models\GroupCourse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdminGroupCourseService
{
    /**
     * @param  array{group_id: int, course_id: int, starts_on?: string|null, ends_on?: string|null}  $data
     */
    public function create(array $data): GroupCourse
    {
        $exists = GroupCourse::query()
            ->where('group_id', $data['group_id'])
            ->where('course_id', $data['course_id'])
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'group_id' => ['Цей курс уже привʼязаний до обраної групи.'],
            ]);
        }

        return GroupCourse::query()->create([
            'group_id' => $data['group_id'],
            'course_id' => $data['course_id'],
            'starts_on' => $data['starts_on'] ?? null,
            'ends_on' => $data['ends_on'] ?? null,
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(GroupCourse $groupCourse, array $data): GroupCourse
    {
        if ($groupCourse->isArchived()) {
            throw ValidationException::withMessages([
                'group_course' => ['Архівні курси групи не можна редагувати.'],
            ]);
        }

        $payload = [];

        foreach (['starts_on', 'ends_on'] as $field) {
            if (array_key_exists($field, $data)) {
                $payload[$field] = $data[$field];
            }
        }

        if ($payload !== []) {
            $groupCourse->update($payload);
        }

        return $groupCourse->fresh(['group', 'course']);
    }

    public function archive(GroupCourse $groupCourse): GroupCourse
    {
        if ($groupCourse->isArchived()) {
            throw ValidationException::withMessages([
                'group_course' => ['Курс групи вже в архіві.'],
            ]);
        }

        if ($groupCourse->hasCancelledLessons()) {
            throw ValidationException::withMessages([
                'group_course' => ['Перед архівацією видаліть усі скасовані заняття.'],
            ]);
        }

        if (! $groupCourse->isReadyForArchive()) {
            throw ValidationException::withMessages([
                'group_course' => ['Курс ще не завершено: є майбутні або поточні заняття.'],
            ]);
        }

        $groupCourse->moveToArchive();

        return $groupCourse->fresh(['group', 'course']);
    }

    public function restore(GroupCourse $groupCourse): GroupCourse
    {
        if (! $groupCourse->isArchived()) {
            throw ValidationException::withMessages([
                'group_course' => ['Курс групи не в архіві.'],
            ]);
        }

        $groupCourse->restoreFromArchive();

        return $groupCourse->fresh(['group', 'course']);
    }

    public function delete(GroupCourse $groupCourse): void
    {
        if ($groupCourse->lessons()->exists()) {
            throw ValidationException::withMessages([
                'group_course' => ['Неможливо видалити: є заняття. Спочатку видаліть заняття або заархівуйте курс.'],
            ]);
        }

        $groupCourse->delete();
    }

    /**
     * @param  list<int>  $groupIds
     * @return list<GroupCourse>
     */
    public function attachGroupsToCourse(int $courseId, array $groupIds): array
    {
        $created = [];

        DB::transaction(function () use ($courseId, $groupIds, &$created): void {
            foreach ($groupIds as $groupId) {
                $groupId = (int) $groupId;

                $exists = GroupCourse::query()
                    ->where('group_id', $groupId)
                    ->where('course_id', $courseId)
                    ->exists();

                if ($exists) {
                    continue;
                }

                $created[] = $this->create([
                    'group_id' => $groupId,
                    'course_id' => $courseId,
                ]);
            }
        });

        return $created;
    }

    /**
     * Синхронізує активні привʼязки групи з переданим списком (додає нові, знімає зняті).
     *
     * @param  list<int>  $groupIds
     */
    public function syncGroupsToCourse(int $courseId, array $groupIds): void
    {
        $groupIds = array_values(array_unique(array_map(intval(...), $groupIds)));

        DB::transaction(function () use ($courseId, $groupIds): void {
            $activeBindings = GroupCourse::query()
                ->where('course_id', $courseId)
                ->notArchived()
                ->get();

            foreach ($activeBindings as $binding) {
                if (in_array((int) $binding->group_id, $groupIds, true)) {
                    continue;
                }

                if ($binding->lessons()->exists()) {
                    throw ValidationException::withMessages([
                        'group_ids' => ['Неможливо відвʼязати групу з існуючими заняттями.'],
                    ]);
                }

                $binding->delete();
            }

            $this->attachGroupsToCourse($courseId, $groupIds);
        });
    }

    /**
     * @return array{
     *     templates_total: int,
     *     group_courses_active: int,
     *     group_courses_archived: int,
     *     ready_for_archive: int
     * }
     */
    public function statistics(): array
    {
        $active = GroupCourse::query()->notArchived()->get();

        return [
            'templates_total' => \App\Models\Course::query()->count(),
            'group_courses_active' => $active->count(),
            'group_courses_archived' => GroupCourse::query()->archived()->count(),
            'ready_for_archive' => $active->filter(
                fn (GroupCourse $groupCourse) => $groupCourse->isReadyForArchive(),
            )->count(),
        ];
    }
}
