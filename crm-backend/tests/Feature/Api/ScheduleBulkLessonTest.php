<?php

namespace Tests\Feature\Api;

use App\Jobs\SendLessonTelegramNotificationJob;
use App\Models\Lesson;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Queue;
use Laravel\Sanctum\Sanctum;
use Tests\Support\CreatesScheduleContext;
use Tests\TestCase;

class ScheduleBulkLessonTest extends TestCase
{
    use CreatesScheduleContext;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-06-01 08:00:00'); // Monday
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_bulk_generates_lessons_on_weekdays_until_end_date(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $response = $this->postJson('/api/lessons/bulk', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T10:00:00',
            'end_time' => '2026-06-01T11:00:00',
            'repeat' => [
                'by_weekdays' => [1, 3, 5],
                'end_date' => '2026-06-12',
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('status', 'success');

        $lessons = Lesson::query()->orderBy('start_time')->get();

        // Mon 1, Wed 3, Fri 5, Mon 8, Wed 10, Fri 12
        $this->assertCount(6, $lessons);

        foreach ($lessons as $lesson) {
            $this->assertContains(
                Carbon::parse($lesson->start_time)->isoWeekday(),
                [1, 3, 5],
            );
            $this->assertSame(10, Carbon::parse($lesson->start_time)->hour);
        }
    }

    public function test_bulk_respects_end_date_boundary(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $this->postJson('/api/lessons/bulk', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T10:00:00',
            'end_time' => '2026-06-01T11:00:00',
            'repeat' => [
                'by_weekdays' => [1],
                'end_date' => '2026-06-03',
            ],
        ])->assertCreated();

        // Mon 1 only (Tue 2 / Wed 3 are not ISO weekday 1)
        $this->assertSame(1, Lesson::query()->count());
    }

    public function test_bulk_fails_when_teacher_overlap(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Lesson::query()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01 10:00:00',
            'end_time' => '2026-06-01 11:00:00',
            'status' => Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ]);

        Sanctum::actingAs($admin);

        $this->postJson('/api/lessons/bulk', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T10:00:00',
            'end_time' => '2026-06-01T11:00:00',
            'repeat' => [
                'by_weekdays' => [1, 3, 5],
                'end_date' => '2026-06-12',
            ],
        ])->assertStatus(422);

        $this->assertSame(1, Lesson::query()->count());
    }

    public function test_bulk_generates_lessons_for_one_month_period(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $this->postJson('/api/lessons/bulk', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T10:00:00',
            'end_time' => '2026-06-01T11:00:00',
            'repeat' => [
                'by_weekdays' => [1, 3, 5],
                'period' => 'month',
            ],
        ])->assertCreated();

        $lessons = Lesson::query()->get();

        $this->assertGreaterThan(0, $lessons->count());
        $this->assertLessThanOrEqual(52, $lessons->count());

        $lastLesson = $lessons->sortBy('start_time')->last();
        $this->assertTrue(
            Carbon::parse($lastLesson->start_time)->lte(Carbon::parse('2026-06-30 23:59:59')),
        );
    }

    public function test_bulk_preview_returns_slots_and_conflict_flags(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Lesson::query()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01 10:00:00',
            'end_time' => '2026-06-01 11:00:00',
            'status' => Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ]);

        Sanctum::actingAs($admin);

        $response = $this->postJson('/api/lessons/bulk/preview', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T10:00:00',
            'end_time' => '2026-06-01T11:00:00',
            'repeat' => [
                'by_weekdays' => [1, 3, 5],
                'end_date' => '2026-06-12',
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.total', 6)
            ->assertJsonPath('data.conflicts', 1);

        $this->assertSame(1, Lesson::query()->count());
    }

    public function test_bulk_dispatches_single_telegram_job_not_per_lesson(): void
    {
        Config::set('services.telegram.bot_token', 'test-token');
        Config::set('services.telegram.chat_id', '12345');
        Queue::fake();

        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $this->postJson('/api/lessons/bulk', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T10:00:00',
            'end_time' => '2026-06-01T11:00:00',
            'repeat' => [
                'frequency' => 'daily',
                'count' => 3,
            ],
        ])->assertCreated();

        Queue::assertPushed(SendLessonTelegramNotificationJob::class, 1);
        Queue::assertPushed(SendLessonTelegramNotificationJob::class, function (SendLessonTelegramNotificationJob $job): bool {
            return $job->event === SendLessonTelegramNotificationJob::EVENT_BULK_CREATED
                && ($job->lessonSnapshot['count'] ?? 0) === 3;
        });
        Queue::assertNotPushed(SendLessonTelegramNotificationJob::class, function (SendLessonTelegramNotificationJob $job): bool {
            return $job->event === SendLessonTelegramNotificationJob::EVENT_CREATED;
        });
    }

    public function test_bulk_legacy_daily_still_works(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $this->postJson('/api/lessons/bulk', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T10:00:00',
            'end_time' => '2026-06-01T11:00:00',
            'repeat' => [
                'frequency' => 'daily',
                'count' => 3,
            ],
        ])->assertCreated();

        $lessons = Lesson::query()->orderBy('start_time')->get();

        $this->assertCount(3, $lessons);
        $this->assertSame('2026-06-01', Carbon::parse($lessons[0]->start_time)->toDateString());
        $this->assertSame('2026-06-02', Carbon::parse($lessons[1]->start_time)->toDateString());
        $this->assertSame('2026-06-03', Carbon::parse($lessons[2]->start_time)->toDateString());
    }
}
