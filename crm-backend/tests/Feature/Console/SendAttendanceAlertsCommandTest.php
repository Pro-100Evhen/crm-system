<?php

namespace Tests\Feature\Console;

use App\Models\AttendanceRecord;
use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use Carbon\Carbon;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class SendAttendanceAlertsCommandTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Queue::fake();

        config([
            'services.telegram.bot_token' => 'test-bot-token',
            'services.telegram.chat_id' => '12345',
            'attendance.late_modes' => [],
        ]);
    }

    public function test_command_sends_telegram_message_when_consecutive_absences_exist(): void
    {
        Http::fake([
            'api.telegram.org/*' => Http::response(['ok' => true], 200),
        ]);

        [$student] = $this->seedConsecutiveAbsences();

        $this->artisan('attendance:send-alerts', ['--force' => true])
            ->assertSuccessful();

        Http::assertSentCount(1);

        Http::assertSent(function ($request) use ($student): bool {
            if (! str_contains($request->url(), '/bottest-bot-token/sendMessage')) {
                return false;
            }

            $body = $request->data();

            return ($body['chat_id'] ?? null) === '12345'
                && str_contains($body['text'] ?? '', $student->name)
                && str_contains($body['text'] ?? '', '🔴');
        });
    }

    public function test_command_sends_only_absent_alert_when_student_also_has_consecutive_late(): void
    {
        config(['attendance.late_modes' => ['consecutive']]);

        Http::fake([
            'api.telegram.org/*' => Http::response(['ok' => true], 200),
        ]);

        Carbon::setTestNow('2026-06-15 18:00:00');

        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $student = StudentFactory::new()->create(['status' => 'active']);
        $group->students()->attach($student->id);
        $course = Course::create(['name' => 'Test Course', 'code' => 'TC-DEDUP']);

        foreach (['2026-06-11', '2026-06-12'] as $day) {
            $lesson = $this->createLesson($group, $course, $teacher, Carbon::parse($day.' 10:00:00'));
            AttendanceRecord::create([
                'lesson_id' => $lesson->id,
                'student_id' => $student->id,
                'status' => AttendanceRecord::STATUS_LATE,
            ]);
        }

        foreach (['2026-06-13', '2026-06-14'] as $day) {
            $lesson = $this->createLesson($group, $course, $teacher, Carbon::parse($day.' 10:00:00'));
            AttendanceRecord::create([
                'lesson_id' => $lesson->id,
                'student_id' => $student->id,
                'status' => AttendanceRecord::STATUS_ABSENT,
            ]);
        }

        $this->artisan('attendance:send-alerts', ['--force' => true])
            ->assertSuccessful();

        Http::assertSentCount(1);

        Http::assertSent(function ($request) use ($student): bool {
            $text = $request->data()['text'] ?? '';

            return str_contains($text, '🔴')
                && str_contains($text, $student->name)
                && ! str_contains($text, '🟡');
        });

        Carbon::setTestNow();
    }

    /**
     * @return array{0: User, 1: Group, 2: User, 3: Course}
     */
    private function seedConsecutiveAbsences(): array
    {
        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $student = StudentFactory::new()->create(['status' => 'active']);
        $group->students()->attach($student->id);
        $course = Course::create(['name' => 'Test Course', 'code' => 'TC-CMD']);

        $lessonOlder = $this->createLesson($group, $course, $teacher, now()->subDays(2)->setTime(10, 0));
        $lessonRecent = $this->createLesson($group, $course, $teacher, now()->subDay()->setTime(10, 0));

        AttendanceRecord::create([
            'lesson_id' => $lessonOlder->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_ABSENT,
        ]);
        AttendanceRecord::create([
            'lesson_id' => $lessonRecent->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_ABSENT,
        ]);

        return [$student, $group, $teacher, $course];
    }

    public function test_command_sends_to_group_telegram_chat_when_set(): void
    {
        Http::fake([
            'api.telegram.org/*' => Http::response(['ok' => true], 200),
        ]);

        $teacher = User::factory()->create();
        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'telegram_chat_id' => '999888777',
        ]);
        $student = StudentFactory::new()->create(['status' => 'active']);
        $group->students()->attach($student->id);
        $course = Course::create(['name' => 'Test Course', 'code' => 'TC-CHAT']);

        $lessonOlder = $this->createLesson($group, $course, $teacher, now()->subDays(2)->setTime(10, 0));
        $lessonRecent = $this->createLesson($group, $course, $teacher, now()->subDay()->setTime(10, 0));

        AttendanceRecord::create([
            'lesson_id' => $lessonOlder->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_ABSENT,
        ]);
        AttendanceRecord::create([
            'lesson_id' => $lessonRecent->id,
            'student_id' => $student->id,
            'status' => AttendanceRecord::STATUS_ABSENT,
        ]);

        $this->artisan('attendance:send-alerts', ['--force' => true])
            ->assertSuccessful();

        Http::assertSent(function ($request): bool {
            return ($request->data()['chat_id'] ?? null) === '999888777';
        });
    }

    private function createLesson(Group $group, Course $course, User $teacher, Carbon $start): Lesson
    {
        return Lesson::create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => $start,
            'end_time' => $start->copy()->addHours(2),
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => true,
        ]);
    }
}
