<?php

namespace App\Services;

use App\Models\Group;
use App\Models\Lesson;
use Illuminate\Support\Carbon;

class GroupProgressService
{
    /**
     * Прогрес курсу: (завершені нескасовані заняття / усі нескасовані) × 100.
     * Статус групи (pending/active) на прогрес не впливає.
     */
    public function calculateForGroupId(int $groupId, ?Carbon $now = null): int
    {
        $now ??= now();

        $baseQuery = Lesson::query()
            ->where('group_id', $groupId)
            ->where('status', '!=', Lesson::STATUS_CANCELLED)
            ->where(function ($query): void {
                $query->where('is_closed', false)->orWhereNull('is_closed');
            });

        $total = (clone $baseQuery)->count();
        if ($total === 0) {
            return 0;
        }

        $completed = (clone $baseQuery)
            ->where('end_time', '<', $now)
            ->count();

        return (int) round($completed / $total * 100);
    }

    public function recalculateAndSave(Group|int $group): void
    {
        $model = $group instanceof Group ? $group : Group::query()->find($group);
        if ($model === null) {
            return;
        }

        $progress = $this->calculateForGroupId((int) $model->id);
        if ((int) $model->progress !== $progress) {
            $model->forceFill(['progress' => $progress])->saveQuietly();
        }
    }

    public function recalculateAll(): void
    {
        Group::query()->select('id')->orderBy('id')->each(
            fn (Group $group) => $this->recalculateAndSave($group),
        );
    }
}
