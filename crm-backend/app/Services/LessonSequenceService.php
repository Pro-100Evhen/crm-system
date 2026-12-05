<?php

namespace App\Services;

use App\Models\Lesson;
use Illuminate\Support\Facades\DB;

class LessonSequenceService
{
    /**
     * Перерахунок номерів активних занять у парі група + курс.
     * Скасовані заняття зберігають заморожений lesson_number і не входять у лічильник.
     */
    public function recalculateForGroupCourse(int $groupId, int $courseId): void
    {
        $lessons = Lesson::query()
            ->where('group_id', $groupId)
            ->where('course_id', $courseId)
            ->orderBy('start_time')
            ->orderBy('id')
            ->get();

        if ($lessons->isEmpty()) {
            return;
        }

        $activeNumber = 0;

        foreach ($lessons as $lesson) {
            if ($lesson->isCancelled()) {
                continue;
            }

            $activeNumber++;

            if ((int) $lesson->lesson_number !== $activeNumber) {
                $this->updateLessonNumber($lesson->id, $activeNumber);
            }
        }

        $this->ensureCancelledFrozenNumbers($lessons);
    }

    public function recalculateAfterLessonMutation(
        int $groupId,
        int $courseId,
        ?int $previousGroupId = null,
        ?int $previousCourseId = null,
    ): void {
        if (
            $previousGroupId !== null
            && $previousCourseId !== null
            && ($previousGroupId !== $groupId || $previousCourseId !== $courseId)
        ) {
            $this->recalculateForGroupCourse($previousGroupId, $previousCourseId);
        }

        $this->recalculateForGroupCourse($groupId, $courseId);
    }

    /**
     * Заморозити номер скасованого заняття перед перерахунком активних.
     */
    public function freezeCancelledLessonNumber(Lesson $lesson): void
    {
        if (! $lesson->isCancelled() || $lesson->lesson_number !== null) {
            return;
        }

        $activeBefore = Lesson::query()
            ->where('group_id', $lesson->group_id)
            ->where('course_id', $lesson->course_id)
            ->where('id', '!=', $lesson->id)
            ->activeForNumbering()
            ->where('start_time', '<', $lesson->start_time)
            ->count();

        $this->updateLessonNumber($lesson->id, $activeBefore + 1);
    }

    public function backfillAll(): void
    {
        $pairs = Lesson::query()
            ->select('group_id', 'course_id')
            ->distinct()
            ->get();

        foreach ($pairs as $pair) {
            $this->recalculateForGroupCourse((int) $pair->group_id, (int) $pair->course_id);
        }
    }

    /**
     * @param  \Illuminate\Support\Collection<int, Lesson>  $lessons
     */
    private function ensureCancelledFrozenNumbers($lessons): void
    {
        foreach ($lessons as $lesson) {
            if (! $lesson->isCancelled() || $lesson->lesson_number !== null) {
                continue;
            }

            $activeBefore = $lessons
                ->filter(fn (Lesson $row) => ! $row->isCancelled() && $row->start_time->lt($lesson->start_time))
                ->count();

            $this->updateLessonNumber($lesson->id, $activeBefore + 1);
        }
    }

    private function updateLessonNumber(int $lessonId, int $number): void
    {
        DB::table('lessons')
            ->where('id', $lessonId)
            ->update(['lesson_number' => $number]);
    }
}
