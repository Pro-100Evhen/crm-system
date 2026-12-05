<?php

namespace App\Observers;

use App\Models\Lesson;
use App\Services\Chat\LessonsTopicReminderService;
use Illuminate\Support\Carbon;

class LessonReminderObserver
{
    public function __construct(
        private readonly LessonsTopicReminderService $reminders,
    ) {}

    public function created(Lesson $lesson): void
    {
        $this->reminders->handleLessonCreated($lesson);
    }

    public function updated(Lesson $lesson): void
    {
        $previousStartTime = null;
        $previousEndTime = null;

        if ($lesson->wasChanged('start_time')) {
            $previousStartTime = Carbon::parse($lesson->getOriginal('start_time'));
            $previousEndTime = Carbon::parse($lesson->getOriginal('end_time'));
        }

        $this->reminders->handleLessonUpdated($lesson, $previousStartTime, $previousEndTime);
    }
}
