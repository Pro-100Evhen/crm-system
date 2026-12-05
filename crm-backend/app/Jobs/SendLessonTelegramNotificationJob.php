<?php

namespace App\Jobs;

use App\Services\LessonTelegramNotificationService;
use App\Services\TelegramBotService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

class SendLessonTelegramNotificationJob implements ShouldQueue
{
    use Queueable;

    public const EVENT_CREATED = 'created';

    public const EVENT_BULK_CREATED = 'bulk_created';

    public const EVENT_UPDATED = 'updated';

    public const EVENT_DELETED = 'deleted';

    /**
     * @param  array<string, mixed>  $lessonSnapshot
     */
    public function __construct(
        public readonly string $event,
        public readonly array $lessonSnapshot,
    ) {}

    public function handle(
        TelegramBotService $telegram,
        LessonTelegramNotificationService $formatter,
    ): void {
        if (! $telegram->isConfigured()) {
            return;
        }

        $text = match ($this->event) {
            self::EVENT_CREATED => $formatter->formatCreatedMessage($this->lessonSnapshot),
            self::EVENT_BULK_CREATED => $formatter->formatBulkCreatedMessage($this->lessonSnapshot),
            self::EVENT_UPDATED => $formatter->formatUpdatedMessage($this->lessonSnapshot),
            self::EVENT_DELETED => $formatter->formatDeletedMessage($this->lessonSnapshot),
            default => null,
        };

        if ($text === null) {
            Log::warning('SendLessonTelegramNotificationJob: unknown event', [
                'event' => $this->event,
            ]);

            return;
        }

        try {
            $telegram->sendMessage($text);
        } catch (\Throwable $e) {
            Log::error('SendLessonTelegramNotificationJob failed', [
                'event' => $this->event,
                'lesson_id' => $this->lessonSnapshot['id'] ?? null,
                'message' => $e->getMessage(),
            ]);

            throw $e;
        }
    }
}
