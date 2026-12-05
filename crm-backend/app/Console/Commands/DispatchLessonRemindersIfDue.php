<?php

namespace App\Console\Commands;

use App\Services\Chat\LessonsTopicReminderService;
use Illuminate\Console\Command;

class DispatchLessonRemindersIfDue extends Command
{
    protected $signature = 'lessons:dispatch-reminders-if-due';

    protected $description = 'Нагадування в топік «Уроки»: 60/30/10 хв, «триває», прибирання старих, скидання meeting_url';

    public function handle(LessonsTopicReminderService $reminders): int
    {
        $sent = $reminders->dispatchDueReminders();

        $this->info("Lesson topic reminders sent: {$sent}");

        return self::SUCCESS;
    }
}
