<?php

namespace Tests\Feature\Api;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\Support\CreatesScheduleContext;
use Tests\TestCase;

class LessonNumberApiTest extends TestCase
{
    use CreatesScheduleContext;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-06-01 10:00:00');
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_created_lessons_receive_lesson_number_in_api(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $this->postJson('/api/lessons', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T12:00:00',
            'end_time' => '2026-06-01T13:00:00',
        ])
            ->assertCreated()
            ->assertJsonPath('data.lesson_number', 1);

        $this->postJson('/api/lessons', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-02T12:00:00',
            'end_time' => '2026-06-02T13:00:00',
        ])
            ->assertCreated()
            ->assertJsonPath('data.lesson_number', 2);
    }

    public function test_cancelled_lesson_keeps_number_and_compresses_active_in_list(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $ids = [];
        foreach (['2026-06-01', '2026-06-02', '2026-06-03', '2026-06-04'] as $day) {
            $ids[] = $this->postJson('/api/lessons', [
                'group_id' => $group->id,
                'course_id' => $course->id,
                'teacher_id' => $teacher->id,
                'start_time' => "{$day}T12:00:00",
                'end_time' => "{$day}T13:00:00",
            ])->json('data.id');
        }

        $this->putJson('/api/lessons/'.$ids[1], ['cancelled' => true])->assertOk();

        $response = $this->getJson('/api/lessons?group_id='.$group->id.'&course_id='.$course->id.'&sort=asc')
            ->assertOk();

        $numbersById = collect($response->json('data.lessons'))
            ->mapWithKeys(fn (array $row) => [$row['id'] => $row['lesson_number']]);

        $this->assertSame(2, $numbersById[$ids[1]]);
        $this->assertSame(1, $numbersById[$ids[0]]);
        $this->assertSame(2, $numbersById[$ids[2]]);
        $this->assertSame(3, $numbersById[$ids[3]]);
    }

    public function test_deleted_lesson_compresses_numbers(): void
    {
        [$admin, $group, $course, $teacher] = $this->seedScheduleContext();

        Sanctum::actingAs($admin);

        $firstId = $this->postJson('/api/lessons', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-01T12:00:00',
            'end_time' => '2026-06-01T13:00:00',
        ])->json('data.id');

        $secondId = $this->postJson('/api/lessons', [
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => '2026-06-02T12:00:00',
            'end_time' => '2026-06-02T13:00:00',
        ])->json('data.id');

        $this->deleteJson('/api/lessons/'.$firstId)->assertOk();

        $this->getJson('/api/lessons/'.$secondId)
            ->assertOk()
            ->assertJsonPath('data.lesson_number', 1);
    }
}
