<?php

namespace App\Services;

use App\Models\Lesson;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class LessonTelegramNotificationService
{
    /**
     * @return array<string, mixed>
     */
    public function snapshotFromLesson(Lesson $lesson): array
    {
        $lesson->loadMissing(['group', 'course', 'teacher']);

        return [
            'id' => $lesson->id,
            'group_name' => $lesson->group?->name,
            'course_name' => $lesson->course?->name,
            'teacher_name' => $lesson->teacher?->name,
            'start_time' => $lesson->start_time?->toIso8601String(),
            'end_time' => $lesson->end_time?->toIso8601String(),
            'status' => $lesson->status,
        ];
    }

    /**
     * @param  Collection<int, Lesson>  $lessons
     * @return array<string, mixed>
     */
    public function snapshotFromBulk(Collection $lessons): array
    {
        if ($lessons->isEmpty()) {
            return ['count' => 0];
        }

        $lessons->each(fn (Lesson $lesson) => $lesson->loadMissing(['group', 'course', 'teacher']));
        $sorted = $lessons->sortBy('start_time')->values();
        $first = $sorted->first();

        return [
            'count' => $lessons->count(),
            'group_name' => $first->group?->name,
            'course_name' => $first->course?->name,
            'teacher_name' => $first->teacher?->name,
            'period_start' => $sorted->first()->start_time?->toIso8601String(),
            'period_end' => $sorted->last()->start_time?->toIso8601String(),
        ];
    }

    /**
     * @param  array<string, mixed>  $snapshot
     */
    public function formatCreatedMessage(array $snapshot): string
    {
        return '📅 Нове заняття'
            ."\nГрупа: ".($snapshot['group_name'] ?? '—')
            ."\nКурс: ".($snapshot['course_name'] ?? '—')
            ."\nВикладач: ".($snapshot['teacher_name'] ?? '—')
            ."\nЧас: ".$this->formatTimeRange($snapshot);
    }

    /**
     * @param  array<string, mixed>  $snapshot
     */
    public function formatBulkCreatedMessage(array $snapshot): string
    {
        $count = (int) ($snapshot['count'] ?? 0);

        return '📅 Масове створення занять'
            ."\nСтворено: {$count}"
            ."\nГрупа: ".($snapshot['group_name'] ?? '—')
            ."\nКурс: ".($snapshot['course_name'] ?? '—')
            ."\nВикладач: ".($snapshot['teacher_name'] ?? '—')
            ."\nПеріод: ".$this->formatPeriodRange($snapshot);
    }

    /**
     * @param  array<string, mixed>  $snapshot
     */
    public function formatUpdatedMessage(array $snapshot): string
    {
        return '✏️ Заняття оновлено'
            ."\nГрупа: ".($snapshot['group_name'] ?? '—')
            ."\nКурс: ".($snapshot['course_name'] ?? '—')
            ."\nВикладач: ".($snapshot['teacher_name'] ?? '—')
            ."\nЧас: ".$this->formatTimeRange($snapshot)
            ."\nСтатус: ".($snapshot['status'] ?? '—');
    }

    /**
     * @param  array<string, mixed>  $snapshot
     */
    public function formatDeletedMessage(array $snapshot): string
    {
        return '🗑 Заняття видалено'
            ."\nГрупа: ".($snapshot['group_name'] ?? '—')
            ."\nКурс: ".($snapshot['course_name'] ?? '—')
            ."\nВикладач: ".($snapshot['teacher_name'] ?? '—')
            ."\nЧас: ".$this->formatTimeRange($snapshot);
    }

    /**
     * @param  array<string, mixed>  $snapshot
     */
    private function formatTimeRange(array $snapshot): string
    {
        $start = ! empty($snapshot['start_time'])
            ? Carbon::parse($snapshot['start_time'])
            : null;
        $end = ! empty($snapshot['end_time'])
            ? Carbon::parse($snapshot['end_time'])
            : null;

        if ($start === null || $end === null) {
            return '—';
        }

        return $start->format('d.m.Y H:i').' – '.$end->format('H:i');
    }

    /**
     * @param  array<string, mixed>  $snapshot
     */
    private function formatPeriodRange(array $snapshot): string
    {
        $start = ! empty($snapshot['period_start'])
            ? Carbon::parse($snapshot['period_start'])
            : null;
        $end = ! empty($snapshot['period_end'])
            ? Carbon::parse($snapshot['period_end'])
            : null;

        if ($start === null || $end === null) {
            return '—';
        }

        if ($start->isSameDay($end)) {
            return $start->format('d.m.Y');
        }

        return $start->format('d.m.Y').' – '.$end->format('d.m.Y');
    }
}
