<?php

namespace Tests\Feature\Observers;

use App\Jobs\SendLessonTelegramNotificationJob;
use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class LessonObserverTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Config::set('services.telegram.bot_token', 'test-token');
        Config::set('services.telegram.chat_id', '12345');
    }

    public function test_created_lesson_dispatches_telegram_job(): void
    {
        Queue::fake();

        $lesson = $this->createLesson();

        Queue::assertPushed(SendLessonTelegramNotificationJob::class, function (SendLessonTelegramNotificationJob $job) use ($lesson): bool {
            return $job->event === SendLessonTelegramNotificationJob::EVENT_CREATED
                && ($job->lessonSnapshot['id'] ?? null) === $lesson->id;
        });
    }

    public function test_deleted_lesson_dispatches_telegram_job(): void
    {
        Queue::fake();

        $lesson = $this->createLesson();
        $lessonId = $lesson->id;

        $lesson->delete();

        Queue::assertPushed(SendLessonTelegramNotificationJob::class, function (SendLessonTelegramNotificationJob $job) use ($lessonId): bool {
            return $job->event === SendLessonTelegramNotificationJob::EVENT_DELETED
                && ($job->lessonSnapshot['id'] ?? null) === $lessonId;
        });
    }

    public function test_job_sends_telegram_message_for_created_lesson(): void
    {
        Http::fake([
            'api.telegram.org/*' => Http::response(['ok' => true], 200),
        ]);

        Queue::fake();

        $lesson = $this->createLesson();
        $lesson->load(['group', 'course', 'teacher']);

        $job = new SendLessonTelegramNotificationJob(
            SendLessonTelegramNotificationJob::EVENT_CREATED,
            [
                'id' => $lesson->id,
                'group_name' => $lesson->group->name,
                'course_name' => $lesson->course->name,
                'teacher_name' => $lesson->teacher->name,
                'start_time' => $lesson->start_time->toIso8601String(),
                'end_time' => $lesson->end_time->toIso8601String(),
                'status' => $lesson->status,
            ],
        );

        $job->handle(
            app(\App\Services\TelegramBotService::class),
            app(\App\Services\LessonTelegramNotificationService::class),
        );

        Http::assertSentCount(1);
    }

    public function test_observer_skips_dispatch_when_telegram_not_configured(): void
    {
        Queue::fake();
        Config::set('services.telegram.bot_token', null);
        Config::set('services.telegram.chat_id', null);

        $this->createLesson();

        Queue::assertNothingPushed();
    }

    public function test_updated_lesson_dispatches_telegram_job_when_schedule_changes(): void
    {
        Queue::fake();

        $lesson = $this->createLesson();

        $lesson->update([
            'start_time' => $lesson->start_time->copy()->addHour(),
            'end_time' => $lesson->end_time->copy()->addHour(),
        ]);

        Queue::assertPushed(SendLessonTelegramNotificationJob::class, function (SendLessonTelegramNotificationJob $job) use ($lesson): bool {
            return $job->event === SendLessonTelegramNotificationJob::EVENT_UPDATED
                && ($job->lessonSnapshot['id'] ?? null) === $lesson->id;
        });
    }

    public function test_updated_lesson_skips_telegram_when_only_irrelevant_fields_change(): void
    {
        Queue::fake();

        $lesson = $this->createLesson();
        Queue::fake();

        $lesson->update(['is_closed' => true]);

        Queue::assertNotPushed(SendLessonTelegramNotificationJob::class, function (SendLessonTelegramNotificationJob $job): bool {
            return $job->event === SendLessonTelegramNotificationJob::EVENT_UPDATED;
        });
    }

    private function createLesson(): Lesson
    {
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::query()->create(['name' => 'English', 'code' => 'EN']);

        return Lesson::query()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => now()->addDay()->setTime(10, 0),
            'end_time' => now()->addDay()->setTime(11, 0),
            'status' => Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ]);
    }
}
