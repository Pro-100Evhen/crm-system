<?php

namespace Tests\Unit;

use App\Models\Lesson;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class LessonStatusComputationTest extends TestCase
{
    public function test_compute_status_from_time(): void
    {
        $start = Carbon::parse('2026-06-01 10:00:00');
        $end = Carbon::parse('2026-06-01 11:00:00');

        $this->assertSame(
            Lesson::STATUS_SCHEDULED,
            Lesson::computeStatusFromTime($start, $end, Carbon::parse('2026-06-01 09:00:00')),
        );

        $this->assertSame(
            Lesson::STATUS_IN_PROGRESS,
            Lesson::computeStatusFromTime($start, $end, Carbon::parse('2026-06-01 10:30:00')),
        );

        $this->assertSame(
            Lesson::STATUS_COMPLETED,
            Lesson::computeStatusFromTime($start, $end, Carbon::parse('2026-06-01 12:00:00')),
        );
    }
}
