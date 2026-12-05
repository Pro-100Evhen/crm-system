<?php

namespace Tests\Feature\Services;

use App\Jobs\SendLessonTopicReminderJob;
use App\Models\Chat;
use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use App\Services\Chat\GroupChatProvisioningService;
use App\Services\Chat\LessonsTopicReminderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Queue;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class LessonsTopicReminderServiceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Queue::fake();
    }

    public function test_lesson_within_60_minutes_dispatches_starter_job_on_create(): void
    {
        $lesson = $this->createLessonWithClassChat(startInMinutes: 45);

        Queue::assertPushed(SendLessonTopicReminderJob::class, function (SendLessonTopicReminderJob $job) use ($lesson): bool {
            return $job->lessonId === $lesson->id
                && $job->stage === LessonsTopicReminderService::STAGE_STARTER;
        });

        $this->assertTrue($lesson->fresh()->hasReminderStage('60'));
        $this->assertFalse($lesson->fresh()->hasReminderStage(LessonsTopicReminderService::STAGE_STARTER));
    }

    public function test_lesson_beyond_60_minutes_does_not_dispatch_starter_on_create(): void
    {
        $lesson = $this->createLessonWithClassChat(startInMinutes: 120);

        Queue::assertNotPushed(SendLessonTopicReminderJob::class);
        $this->assertSame([], $lesson->fresh()->reminderStagesSent());
    }

    public function test_starter_message_shows_actual_minutes_remaining(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-06-29 10:00:00'));

        $lesson = $this->createLessonWithClassChat(startInMinutes: 20);

        app(LessonsTopicReminderService::class)->sendStageReminder($lesson->fresh(), LessonsTopicReminderService::STAGE_STARTER);

        $message = $this->latestReminderMessage();
        $this->assertStringContainsString('20 хв', (string) $message?->message);

        Carbon::setTestNow();
    }

    public function test_dispatch_sends_60_minute_reminder_when_checkpoint_passed(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-06-29 10:00:00'));

        $lesson = $this->createLessonWithClassChat(startInMinutes: 120);

        Carbon::setTestNow($lesson->start_time->copy()->subMinutes(60));

        $sent = app(LessonsTopicReminderService::class)->dispatchDueReminders();

        $this->assertSame(1, $sent);
        $this->assertTrue($lesson->fresh()->hasReminderStage('60'));

        $message = $this->latestReminderMessage();
        $this->assertStringContainsString('1 год', (string) $message?->message);

        Carbon::setTestNow();
    }

    public function test_late_created_lesson_skips_passed_checkpoints_and_sends_remaining(): void
    {
        $lesson = $this->createLessonWithClassChat(startInMinutes: 45);
        $lesson->forceFill([
            'reminder_stages_sent' => [
                LessonsTopicReminderService::STAGE_STARTER,
                '60',
            ],
        ])->saveQuietly();

        Carbon::setTestNow($lesson->start_time->copy()->subMinutes(30));

        $sent = app(LessonsTopicReminderService::class)->dispatchDueReminders();

        $this->assertSame(1, $sent);
        $this->assertTrue($lesson->fresh()->hasReminderStage('30'));

        $message = $this->latestReminderMessage();
        $this->assertStringContainsString('30 хв', (string) $message?->message);

        Carbon::setTestNow();
    }

    public function test_created_20_minutes_before_sends_starter_then_10_minute_reminder(): void
    {
        $lesson = $this->createLessonWithClassChat(startInMinutes: 20);
        $lesson->forceFill([
            'reminder_stages_sent' => [
                LessonsTopicReminderService::STAGE_STARTER,
                '60',
                '30',
            ],
        ])->saveQuietly();

        app(LessonsTopicReminderService::class)->sendStageReminder($lesson->fresh(), LessonsTopicReminderService::STAGE_STARTER);

        Carbon::setTestNow($lesson->start_time->copy()->subMinutes(10));

        $sent = app(LessonsTopicReminderService::class)->dispatchDueReminders();

        $this->assertSame(1, $sent);
        $this->assertTrue($lesson->fresh()->hasReminderStage('10'));

        Carbon::setTestNow();
    }

    public function test_reminder_includes_group_default_lesson_url(): void
    {
        $lesson = $this->createLessonWithClassChat(startInMinutes: 20);
        $lesson->group->update(['default_lesson_url' => 'https://zoom.us/j/test-room']);

        app(LessonsTopicReminderService::class)->sendStageReminder($lesson->fresh(), LessonsTopicReminderService::STAGE_STARTER);

        $message = $this->latestReminderMessage();
        $this->assertStringContainsString('https://zoom.us/j/test-room', (string) $message?->message);
    }

    public function test_lesson_meeting_url_overrides_group_default(): void
    {
        $lesson = $this->createLessonWithClassChat(startInMinutes: 20);
        $lesson->group->update(['default_lesson_url' => 'https://zoom.us/j/default']);
        $lesson->update(['meeting_url' => 'https://meet.google.com/special']);

        app(LessonsTopicReminderService::class)->sendStageReminder($lesson->fresh(), LessonsTopicReminderService::STAGE_STARTER);

        $message = $this->latestReminderMessage();
        $this->assertStringContainsString('https://meet.google.com/special', (string) $message?->message);
        $this->assertStringNotContainsString('https://zoom.us/j/default', (string) $message?->message);
    }

    public function test_time_changed_notice_after_reminder_was_sent(): void
    {
        $lesson = $this->createLessonWithClassChat(startInMinutes: 20);
        $originalStart = $lesson->start_time->copy();
        $originalEnd = $lesson->end_time->copy();

        app(LessonsTopicReminderService::class)->sendStageReminder($lesson->fresh(), LessonsTopicReminderService::STAGE_STARTER);

        $lesson->update([
            'start_time' => $originalStart->copy()->addHour(),
            'end_time' => $originalEnd->copy()->addHour(),
        ]);

        $topicId = Chat::query()->where('topic_slug', 'lessons')->value('id');
        $messages = Chat::query()->find($topicId)?->messages()->orderBy('id')->get() ?? collect();

        $this->assertTrue(
            $messages->contains(fn ($message) => str_contains((string) $message->message, 'Час заняття змінено')),
        );
    }

    public function test_cancelled_lesson_does_not_send_reminder(): void
    {
        $lesson = $this->createLessonWithClassChat(startInMinutes: 120);
        $lesson->update(['status' => Lesson::STATUS_CANCELLED]);

        $sent = app(LessonsTopicReminderService::class)->sendStageReminder($lesson->fresh(), '60');

        $this->assertFalse($sent);
        $this->assertFalse($lesson->fresh()->hasReminderStage('60'));
    }

    public function test_new_stage_reminder_replaces_previous_message(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-06-29 10:00:00'));

        $lesson = $this->createLessonWithClassChat(startInMinutes: 120);
        $service = app(LessonsTopicReminderService::class);

        Carbon::setTestNow($lesson->start_time->copy()->subMinutes(60));
        $service->sendStageReminder($lesson->fresh(), '60');

        Carbon::setTestNow($lesson->start_time->copy()->subMinutes(30));
        $service->sendStageReminder($lesson->fresh(), '30');

        $topicId = Chat::query()->where('topic_slug', 'lessons')->value('id');
        $reminderCount = Chat::query()
            ->find($topicId)
            ?->messages()
            ->where('message', 'like', '%Нагадування про заняття%')
            ->count();

        $this->assertSame(1, $reminderCount);
        $this->assertStringContainsString('30 хв', (string) $this->latestReminderMessage()?->message);

        Carbon::setTestNow();
    }

    public function test_live_reminder_sent_when_lesson_started(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-06-29 10:00:00'));

        $lesson = $this->createLessonWithClassChat(startInMinutes: 0);
        $lesson->update([
            'start_time' => Carbon::parse('2026-06-29 10:00:00'),
            'end_time' => Carbon::parse('2026-06-29 11:30:00'),
        ]);

        Carbon::setTestNow(Carbon::parse('2026-06-29 10:15:00'));

        $sent = app(LessonsTopicReminderService::class)->dispatchDueReminders();

        $this->assertGreaterThanOrEqual(1, $sent);
        $this->assertStringContainsString(
            'Заняття триває',
            (string) $this->latestReminderMessage()?->message,
        );

        Carbon::setTestNow();
    }

    public function test_live_reminder_is_not_duplicated_on_repeated_dispatch(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-06-29 11:35:00', 'UTC'));

        $lesson = $this->createLessonWithClassChat(startInMinutes: 0);
        $lesson->update([
            'start_time' => Carbon::parse('2026-06-29 11:30:00', 'UTC'),
            'end_time' => Carbon::parse('2026-06-29 12:30:00', 'UTC'),
        ]);

        $service = app(LessonsTopicReminderService::class);
        $service->dispatchDueReminders();
        $service->dispatchDueReminders();

        $topicId = Chat::query()->where('topic_slug', 'lessons')->value('id');
        $liveCount = \App\Models\Message::query()
            ->where('chat_id', $topicId)
            ->where('message', 'like', '%'.LessonsTopicReminderService::LIVE_HEADER.'%')
            ->count();

        $this->assertSame(1, $liveCount);

        Carbon::setTestNow();
    }

    public function test_reminder_time_uses_display_timezone(): void
    {
        config(['app.display_timezone' => 'Europe/Kyiv']);
        Carbon::setTestNow(Carbon::parse('2026-06-29 10:00:00', 'UTC'));

        $lesson = $this->createLessonWithClassChat(startInMinutes: 90);
        $lesson->update([
            'start_time' => Carbon::parse('2026-06-29 11:30:00', 'UTC'),
            'end_time' => Carbon::parse('2026-06-29 12:30:00', 'UTC'),
        ]);

        Carbon::setTestNow(Carbon::parse('2026-06-29 10:30:00', 'UTC'));

        app(LessonsTopicReminderService::class)->sendStageReminder($lesson->fresh(), '60');

        $message = $this->latestReminderMessage();
        $this->assertStringContainsString('14:30', (string) $message?->message);
        $this->assertStringContainsString('15:30', (string) $message?->message);

        Carbon::setTestNow();
    }

    public function test_meeting_url_cleared_after_lesson_end_grace_period(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-06-29 12:00:00'));

        $lesson = $this->createLessonWithClassChat(startInMinutes: -120);
        $lesson->update([
            'start_time' => Carbon::parse('2026-06-29 09:00:00'),
            'end_time' => Carbon::parse('2026-06-29 10:30:00'),
            'meeting_url' => 'https://meet.google.com/one-off',
        ]);

        app(LessonsTopicReminderService::class)->dispatchDueReminders();

        $this->assertNull($lesson->fresh()->meeting_url);

        Carbon::setTestNow();
    }

    private function latestReminderMessage(): ?\App\Models\Message
    {
        $topicId = Chat::query()->where('topic_slug', 'lessons')->value('id');

        return Chat::query()
            ->find($topicId)
            ?->messages()
            ->where(function ($query) {
                $query->where('message', 'like', '%'.LessonsTopicReminderService::REMINDER_HEADER.'%')
                    ->orWhere('message', 'like', '%'.LessonsTopicReminderService::LIVE_HEADER.'%');
            })
            ->latest('id')
            ->first();
    }

    private function createLessonWithClassChat(int $startInMinutes): Lesson
    {
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $group = Group::factory()->active()->create(['teacher_id' => $teacher->id]);
        $course = Course::query()->create(['name' => 'German B2', 'code' => 'DE-B2']);

        app(GroupChatProvisioningService::class)->ensureClassChat($group, $teacher);

        $start = Carbon::now()->addMinutes($startInMinutes);
        $end = $start->copy()->addMinutes(90);

        return Lesson::query()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => $start,
            'end_time' => $end,
            'status' => Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ]);
    }
}
