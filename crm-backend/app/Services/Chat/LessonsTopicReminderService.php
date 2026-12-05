<?php

namespace App\Services\Chat;

use App\Jobs\SendLessonTopicReminderJob;
use App\Models\Chat;
use App\Models\Lesson;
use App\Models\Message;
use App\Models\User;
use App\Services\ChatService;
use App\Services\MessageService;
use App\Support\LessonChatDisplay;
use App\Support\LessonsTopicChat;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;

class LessonsTopicReminderService
{
    public const STAGE_STARTER = 'starter';

    public const STAGE_LIVE = 'live';

    /** @var list<int> */
    public const SCHEDULED_STAGE_MINUTES = [60, 30, 10];

    public const REMINDER_HEADER = '📅 Нагадування про заняття';

    public const LIVE_HEADER = '📅 Заняття триває';

    public const TIME_CHANGED_HEADER = '✏️ Час заняття змінено';

    /** @var list<string> */
    public const AUTOMATED_MESSAGE_HEADERS = [
        self::REMINDER_HEADER,
        self::LIVE_HEADER,
        self::TIME_CHANGED_HEADER,
    ];

    public const MEETING_URL_GRACE_MINUTES = 30;

    public const LESSON_MESSAGE_MARKER_PREFIX = '[crm-lesson:';

    public function __construct(
        private readonly ChatService $chatService,
        private readonly LessonsTopicWelcomeService $lessonsTopicWelcome,
        private readonly MessageService $messageService,
    ) {}

    public function handleLessonCreated(Lesson $lesson): void
    {
        if ($lesson->group_id !== null) {
            $this->lessonsTopicWelcome->removeStaleEmptyWelcomeMessages((int) $lesson->group_id);
        }

        $lesson->refresh();

        if (! $this->shouldConsiderForPreStartReminder($lesson)) {
            return;
        }

        $minutesUntil = $this->minutesUntilStart($lesson);

        if ($minutesUntil >= 60) {
            return;
        }

        $skippedStages = [];

        foreach (self::SCHEDULED_STAGE_MINUTES as $checkpointMinutes) {
            if ($this->checkpointHasPassed($lesson, $checkpointMinutes)) {
                $skippedStages[] = (string) $checkpointMinutes;
            }
        }

        if ($skippedStages !== []) {
            $lesson->forceFill(['reminder_stages_sent' => $skippedStages])->saveQuietly();
        }

        SendLessonTopicReminderJob::dispatch($lesson->id, self::STAGE_STARTER)
            ->delay(now()->addMinute());
    }

    public function handleLessonUpdated(Lesson $lesson, ?Carbon $previousStartTime, ?Carbon $previousEndTime = null): void
    {
        $lesson->refresh();

        if ($lesson->isCancelled()) {
            $this->deleteActiveReminderMessage($lesson);

            return;
        }

        if ($previousStartTime === null || $lesson->start_time->equalTo($previousStartTime)) {
            return;
        }

        if ($this->hasAnySentReminder($lesson)) {
            $this->sendTimeChangedNotice($lesson, $previousStartTime, $previousEndTime);
        }

        $lesson->forceFill(['reminder_stages_sent' => null])->saveQuietly();
        $this->handleLessonCreated($lesson->fresh());
    }

    /**
     * Cron: нагадування 60/30/10 хв, «заняття триває», прибирання після кінця, скидання meeting_url.
     */
    public function dispatchDueReminders(): int
    {
        $sent = 0;
        $sent += $this->dispatchPreStartReminders();
        $sent += $this->dispatchLiveReminders();
        $this->cleanupEndedLessonReminders();
        $this->expireMeetingUrlOverrides();

        return $sent;
    }

    public function sendStageReminder(Lesson $lesson, string $stage): bool
    {
        $lesson->refresh();

        if ($stage === self::STAGE_LIVE) {
            if (! $this->shouldConsiderForLiveReminder($lesson)) {
                return false;
            }

            if ($lesson->hasReminderStage($stage) && $this->activeLiveReminderExists($lesson)) {
                return false;
            }
        } elseif (! $this->shouldConsiderForPreStartReminder($lesson) || $lesson->hasReminderStage($stage)) {
            return false;
        }

        $topic = LessonsTopicChat::resolveForGroup((int) $lesson->group_id);
        if ($topic === null) {
            return false;
        }

        $sender = $this->resolveSender($lesson);
        if ($sender === null) {
            return false;
        }

        try {
            $this->publishReminderMessage(
                $topic,
                $sender,
                $lesson,
                $this->formatStageMessage($lesson, $stage),
            );
        } catch (\Throwable $e) {
            Log::warning('LessonsTopicReminderService: failed to send reminder', [
                'lesson_id' => $lesson->id,
                'stage' => $stage,
                'message' => $e->getMessage(),
            ]);

            return false;
        }

        $lesson->markReminderStageSent($stage);

        return true;
    }

    public function resolveEffectiveMeetingUrl(Lesson $lesson): ?string
    {
        $lesson->loadMissing('group');

        $url = $lesson->meeting_url ?: $lesson->group?->default_lesson_url;

        return filled($url) ? (string) $url : null;
    }

    private function dispatchPreStartReminders(): int
    {
        $now = Carbon::now();

        $lessons = Lesson::query()
            ->with(['group', 'course', 'teacher'])
            ->where('start_time', '>', $now)
            ->where('start_time', '<=', $now->copy()->addHour())
            ->where('status', '!=', Lesson::STATUS_CANCELLED)
            ->where('is_closed', false)
            ->orderBy('start_time')
            ->get();

        $sent = 0;

        foreach ($lessons as $lesson) {
            foreach (self::SCHEDULED_STAGE_MINUTES as $checkpointMinutes) {
                $stage = (string) $checkpointMinutes;

                if ($lesson->hasReminderStage($stage)) {
                    continue;
                }

                if (! $this->checkpointHasPassed($lesson, $checkpointMinutes)) {
                    continue;
                }

                if ($this->sendStageReminder($lesson, $stage)) {
                    $sent++;
                }
            }
        }

        return $sent;
    }

    private function dispatchLiveReminders(): int
    {
        $now = Carbon::now();

        $lessons = Lesson::query()
            ->with(['group', 'course', 'teacher'])
            ->where('start_time', '<=', $now)
            ->where('end_time', '>', $now)
            ->where('status', '!=', Lesson::STATUS_CANCELLED)
            ->where('is_closed', false)
            ->orderBy('start_time')
            ->get();

        $sent = 0;

        foreach ($lessons as $lesson) {
            if ($this->sendStageReminder($lesson, self::STAGE_LIVE)) {
                $sent++;
            }
        }

        return $sent;
    }

    private function cleanupEndedLessonReminders(): void
    {
        $lessons = Lesson::query()
            ->whereNotNull('reminder_message_id')
            ->where('end_time', '<=', now())
            ->get();

        foreach ($lessons as $lesson) {
            $this->deleteActiveReminderMessage($lesson);
        }
    }

    private function expireMeetingUrlOverrides(): void
    {
        Lesson::query()
            ->whereNotNull('meeting_url')
            ->where('end_time', '<=', now()->subMinutes(self::MEETING_URL_GRACE_MINUTES))
            ->update(['meeting_url' => null]);
    }

    private function publishReminderMessage(Chat $topic, User $sender, Lesson $lesson, string $body): Message
    {
        $this->purgeLessonAutomatedMessages($topic, $lesson);
        $this->deleteActiveReminderMessage($lesson);

        $message = $this->chatService->sendMessage(
            $topic,
            $sender,
            $this->appendLessonMarker($body, $lesson->id),
        );
        $lesson->forceFill(['reminder_message_id' => $message->id])->saveQuietly();

        return $message;
    }

    private function purgeLessonAutomatedMessages(Chat $topic, Lesson $lesson): void
    {
        $marker = $this->lessonMarker($lesson->id);
        $legacyHeaders = self::AUTOMATED_MESSAGE_HEADERS;

        $messages = Message::query()
            ->where('chat_id', $topic->id)
            ->where(function ($query) use ($marker, $legacyHeaders) {
                $query->where('message', 'like', '%'.$marker.'%');

                foreach ($legacyHeaders as $header) {
                    $query->orWhere('message', 'like', '%'.$header.'%');
                }
            })
            ->get();

        foreach ($messages as $message) {
            $this->messageService->deleteSystemMessage($message);
        }
    }

    private function activeLiveReminderExists(Lesson $lesson): bool
    {
        if ($lesson->reminder_message_id === null) {
            return false;
        }

        $message = Message::query()->find($lesson->reminder_message_id);

        return $message !== null && str_contains((string) $message->message, self::LIVE_HEADER);
    }

    private function appendLessonMarker(string $body, int $lessonId): string
    {
        return $body."\n".$this->lessonMarker($lessonId);
    }

    private function lessonMarker(int $lessonId): string
    {
        return self::LESSON_MESSAGE_MARKER_PREFIX.$lessonId.']';
    }

    private function deleteActiveReminderMessage(Lesson $lesson): void
    {
        if ($lesson->reminder_message_id === null) {
            return;
        }

        $message = Message::query()->find($lesson->reminder_message_id);

        if ($message !== null) {
            $this->messageService->deleteSystemMessage($message);
        }

        $lesson->forceFill(['reminder_message_id' => null])->saveQuietly();
    }

    private function sendTimeChangedNotice(Lesson $lesson, Carbon $previousStartTime, ?Carbon $previousEndTime): void
    {
        if (! $this->shouldConsiderForPreStartReminder($lesson) && ! $this->shouldConsiderForLiveReminder($lesson)) {
            return;
        }

        $topic = LessonsTopicChat::resolveForGroup((int) $lesson->group_id);
        if ($topic === null) {
            return;
        }

        $sender = $this->resolveSender($lesson);
        if ($sender === null) {
            return;
        }

        $previousEndTime ??= $lesson->end_time;

        try {
            $this->publishReminderMessage(
                $topic,
                $sender,
                $lesson,
                $this->formatTimeChangedMessage($lesson, $previousStartTime, $previousEndTime),
            );
        } catch (\Throwable $e) {
            Log::warning('LessonsTopicReminderService: failed to send time changed notice', [
                'lesson_id' => $lesson->id,
                'message' => $e->getMessage(),
            ]);
        }
    }

    private function shouldConsiderForPreStartReminder(Lesson $lesson): bool
    {
        if ($lesson->isCancelled() || $lesson->group_id === null) {
            return false;
        }

        return $lesson->start_time !== null && $lesson->start_time->gt(now());
    }

    private function shouldConsiderForLiveReminder(Lesson $lesson): bool
    {
        if ($lesson->isCancelled() || $lesson->group_id === null) {
            return false;
        }

        if ($lesson->start_time === null || $lesson->end_time === null) {
            return false;
        }

        $now = now();

        return $lesson->start_time->lte($now) && $lesson->end_time->gt($now);
    }

    private function hasAnySentReminder(Lesson $lesson): bool
    {
        return $lesson->reminderStagesSent() !== [];
    }

    private function minutesUntilStart(Lesson $lesson): int
    {
        return max(0, (int) now()->diffInMinutes($lesson->start_time, false));
    }

    private function checkpointHasPassed(Lesson $lesson, int $minutesBeforeStart): bool
    {
        return now()->gte($lesson->start_time->copy()->subMinutes($minutesBeforeStart));
    }

    private function resolveSender(Lesson $lesson): ?User
    {
        $lesson->loadMissing('group');

        $teacherId = $lesson->effectiveTeacherId() ?? $lesson->group?->teacher_id;

        if ($teacherId === null) {
            return null;
        }

        return User::query()->find($teacherId);
    }

    private function formatStageMessage(Lesson $lesson, string $stage): string
    {
        $lesson->loadMissing(['group', 'course']);

        if ($stage === self::STAGE_LIVE) {
            $lines = [self::LIVE_HEADER, '', ...$this->lessonContextLines($lesson)];
        } else {
            $lines = [
                self::REMINDER_HEADER,
                '',
                'До початку залишилось: '.$this->remainingTimeLabel($lesson, $stage),
                '',
                ...$this->lessonContextLines($lesson),
            ];
        }

        return $this->appendMeetingUrlLines($lines, $lesson);
    }

    /**
     * @return list<string>
     */
    private function lessonContextLines(Lesson $lesson): array
    {
        return [
            'Група: '.($lesson->group?->name ?? '—'),
            'Курс: '.($lesson->course?->name ?? '—'),
            'Час: '.$this->formatTimeRange($lesson),
        ];
    }

    private function remainingTimeLabel(Lesson $lesson, string $stage): string
    {
        return match ($stage) {
            self::STAGE_STARTER => $this->formatMinutesLabel($this->minutesUntilStart($lesson)),
            '60' => '1 год',
            '30' => '30 хв',
            '10' => '10 хв',
            default => $this->formatMinutesLabel($this->minutesUntilStart($lesson)),
        };
    }

    /**
     * @param  list<string>  $lines
     */
    private function appendMeetingUrlLines(array $lines, Lesson $lesson): string
    {
        $url = $this->resolveEffectiveMeetingUrl($lesson);
        if ($url !== null) {
            $lines[] = '';
            $lines[] = '🔗 Приєднатись: '.$url;
        }

        return implode("\n", $lines);
    }

    private function formatMinutesLabel(int $minutes): string
    {
        if ($minutes >= 60) {
            $hours = intdiv($minutes, 60);
            $rest = $minutes % 60;

            if ($rest === 0) {
                return $hours === 1 ? '1 год' : "{$hours} год";
            }

            return "{$hours} год {$rest} хв";
        }

        return "{$minutes} хв";
    }

    private function formatTimeChangedMessage(Lesson $lesson, Carbon $previousStartTime, Carbon $previousEndTime): string
    {
        $lesson->loadMissing(['group', 'course']);

        $lines = [
            self::TIME_CHANGED_HEADER,
            '',
            'Група: '.($lesson->group?->name ?? '—'),
            'Курс: '.($lesson->course?->name ?? '—'),
            'Було: '.LessonChatDisplay::formatTimeRange($previousStartTime, $previousEndTime),
            'Стало: '.$this->formatTimeRange($lesson),
        ];

        return $this->appendMeetingUrlLines($lines, $lesson);
    }

    private function formatTimeRange(Lesson $lesson): string
    {
        if ($lesson->start_time === null || $lesson->end_time === null) {
            return '—';
        }

        return LessonChatDisplay::formatTimeRange($lesson->start_time, $lesson->end_time);
    }
}
