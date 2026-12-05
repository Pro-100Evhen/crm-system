<?php

namespace App\Observers;

use App\Jobs\SendLessonTelegramNotificationJob;
use App\Models\Lesson;
use App\Services\LessonTelegramNotificationService;
use App\Services\TelegramBotService;
use Closure;

class LessonObserver
{
    private static int $suppressCreated = 0;

    /** @var list<string> */
    private const UPDATED_NOTIFY_FIELDS = [
        'group_id',
        'course_id',
        'teacher_id',
        'start_time',
        'end_time',
        'status',
    ];

    public function __construct(
        private readonly LessonTelegramNotificationService $notificationService,
        private readonly TelegramBotService $telegram,
    ) {}

    /**
     * @template TReturn
     *
     * @param  Closure(): TReturn  $callback
     * @return TReturn
     */
    public static function withoutCreatedNotifications(Closure $callback): mixed
    {
        self::$suppressCreated++;

        try {
            return $callback();
        } finally {
            self::$suppressCreated--;
        }
    }

    public function created(Lesson $lesson): void
    {
        if (self::$suppressCreated > 0) {
            return;
        }

        $this->dispatchNotification(
            SendLessonTelegramNotificationJob::EVENT_CREATED,
            $lesson,
        );
    }

    public function updated(Lesson $lesson): void
    {
        if (! $lesson->wasChanged(self::UPDATED_NOTIFY_FIELDS)) {
            return;
        }

        $this->dispatchNotification(
            SendLessonTelegramNotificationJob::EVENT_UPDATED,
            $lesson,
        );
    }

    public function deleted(Lesson $lesson): void
    {
        $this->dispatchNotification(
            SendLessonTelegramNotificationJob::EVENT_DELETED,
            $lesson,
        );
    }

    public function dispatchBulkCreatedNotification(\Illuminate\Support\Collection $lessons): void
    {
        if ($lessons->isEmpty() || ! $this->telegram->isConfigured()) {
            return;
        }

        SendLessonTelegramNotificationJob::dispatch(
            SendLessonTelegramNotificationJob::EVENT_BULK_CREATED,
            $this->notificationService->snapshotFromBulk($lessons),
        );
    }

    private function dispatchNotification(string $event, Lesson $lesson): void
    {
        if (! $this->telegram->isConfigured()) {
            return;
        }

        SendLessonTelegramNotificationJob::dispatch(
            $event,
            $this->notificationService->snapshotFromLesson($lesson),
        );
    }
}
