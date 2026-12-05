<?php

namespace Tests\Unit;

use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use App\Services\AttendanceAlertScheduleService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class AttendanceAlertScheduleServiceTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_should_run_thirty_minutes_after_last_lesson_end(): void
    {
        Cache::flush();
        Carbon::setTestNow('2026-06-10 18:00:00');

        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::create(['name' => 'C', 'code' => 'C1']);

        Lesson::create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-10 10:00:00',
            'end_time' => '2026-06-10 11:00:00',
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => true,
        ]);

        $service = new AttendanceAlertScheduleService;

        Carbon::setTestNow('2026-06-10 11:20:00');
        $this->assertFalse($service->shouldRunNow());

        Carbon::setTestNow('2026-06-10 11:31:00');
        $this->assertTrue($service->shouldRunNow());
    }

    public function test_mark_sent_prevents_second_run_same_day(): void
    {
        Cache::flush();
        Carbon::setTestNow('2026-06-10 12:00:00');

        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::create(['name' => 'C', 'code' => 'C2']);

        Lesson::create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-10 09:00:00',
            'end_time' => '2026-06-10 10:00:00',
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => true,
        ]);

        $service = new AttendanceAlertScheduleService;
        $this->assertTrue($service->shouldRunNow());

        $service->markSentForDate();
        $this->assertFalse($service->shouldRunNow());
    }
}
