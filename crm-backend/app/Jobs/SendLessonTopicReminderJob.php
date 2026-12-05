<?php

namespace App\Jobs;

use App\Models\Lesson;
use App\Services\Chat\LessonsTopicReminderService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class SendLessonTopicReminderJob implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly int $lessonId,
        public readonly string $stage,
    ) {}

    public function handle(LessonsTopicReminderService $reminders): void
    {
        $lesson = Lesson::query()->find($this->lessonId);

        if ($lesson === null) {
            return;
        }

        $reminders->sendStageReminder($lesson, $this->stage);
    }
}
