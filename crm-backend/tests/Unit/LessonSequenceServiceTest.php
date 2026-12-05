<?php

namespace Tests\Unit;

use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use App\Services\LessonSequenceService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class LessonSequenceServiceTest extends TestCase
{
    use RefreshDatabase;

    private LessonSequenceService $service;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-06-01 10:00:00');
        $this->service = app(LessonSequenceService::class);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_assigns_sequential_numbers_by_start_time(): void
    {
        [$group, $course, $teacher] = $this->seedContext();

        $this->createLesson($group, $course, $teacher, '2026-06-03 10:00:00');
        $this->createLesson($group, $course, $teacher, '2026-06-01 10:00:00');
        $this->createLesson($group, $course, $teacher, '2026-06-02 10:00:00');

        $this->service->recalculateForGroupCourse($group->id, $course->id);

        $numbers = Lesson::query()
            ->where('group_id', $group->id)
            ->where('course_id', $course->id)
            ->orderBy('start_time')
            ->pluck('lesson_number')
            ->all();

        $this->assertSame([1, 2, 3], $numbers);
    }

    public function test_cancelled_lesson_keeps_frozen_number_and_active_compress(): void
    {
        [$group, $course, $teacher] = $this->seedContext();

        $lesson1 = $this->createLesson($group, $course, $teacher, '2026-06-01 10:00:00');
        $lesson2 = $this->createLesson($group, $course, $teacher, '2026-06-02 10:00:00');
        $lesson3 = $this->createLesson($group, $course, $teacher, '2026-06-03 10:00:00');
        $lesson4 = $this->createLesson($group, $course, $teacher, '2026-06-04 10:00:00');

        $this->service->recalculateForGroupCourse($group->id, $course->id);

        $lesson2->update(['status' => Lesson::STATUS_CANCELLED]);
        $this->service->recalculateForGroupCourse($group->id, $course->id);

        $this->assertSame(2, $lesson2->fresh()->lesson_number);
        $this->assertSame(1, $lesson1->fresh()->lesson_number);
        $this->assertSame(2, $lesson3->fresh()->lesson_number);
        $this->assertSame(3, $lesson4->fresh()->lesson_number);
    }

    public function test_inserted_lesson_shifts_following_numbers(): void
    {
        [$group, $course, $teacher] = $this->seedContext();

        $this->createLesson($group, $course, $teacher, '2026-06-01 10:00:00');
        $lesson3 = $this->createLesson($group, $course, $teacher, '2026-06-03 10:00:00');
        $this->createLesson($group, $course, $teacher, '2026-06-04 10:00:00');

        $this->service->recalculateForGroupCourse($group->id, $course->id);

        $inserted = $this->createLesson($group, $course, $teacher, '2026-06-02 10:00:00');
        $this->service->recalculateForGroupCourse($group->id, $course->id);

        $this->assertSame(2, $inserted->fresh()->lesson_number);
        $this->assertSame(3, $lesson3->fresh()->lesson_number);
    }

    public function test_restore_cancelled_lesson_recalculates_active_sequence(): void
    {
        [$group, $course, $teacher] = $this->seedContext();

        $lesson1 = $this->createLesson($group, $course, $teacher, '2026-06-01 10:00:00');
        $lesson2 = $this->createLesson($group, $course, $teacher, '2026-06-02 10:00:00');
        $lesson3 = $this->createLesson($group, $course, $teacher, '2026-06-03 10:00:00');

        $this->service->recalculateForGroupCourse($group->id, $course->id);

        $lesson2->update(['status' => Lesson::STATUS_CANCELLED]);
        $this->service->recalculateForGroupCourse($group->id, $course->id);

        $lesson2->update(['status' => Lesson::STATUS_SCHEDULED]);
        $this->service->recalculateForGroupCourse($group->id, $course->id);

        $this->assertSame(1, $lesson1->fresh()->lesson_number);
        $this->assertSame(2, $lesson2->fresh()->lesson_number);
        $this->assertSame(3, $lesson3->fresh()->lesson_number);
    }

    public function test_numbers_are_isolated_per_group_course_pair(): void
    {
        [$groupA, $courseA, $teacher] = $this->seedContext();
        $groupB = Group::factory()->create(['teacher_id' => $teacher->id]);
        $courseB = Course::query()->create(['name' => 'Math', 'code' => 'MA-1']);

        $this->createLesson($groupA, $courseA, $teacher, '2026-06-01 10:00:00');
        $this->createLesson($groupB, $courseB, $teacher, '2026-06-05 10:00:00');

        $this->service->recalculateForGroupCourse($groupA->id, $courseA->id);
        $this->service->recalculateForGroupCourse($groupB->id, $courseB->id);

        $this->assertSame(1, Lesson::query()->where('group_id', $groupA->id)->value('lesson_number'));
        $this->assertSame(1, Lesson::query()->where('group_id', $groupB->id)->value('lesson_number'));
    }

    /**
     * @return array{0: Group, 1: Course, 2: User}
     */
    private function seedContext(): array
    {
        $teacher = User::factory()->create();
        $group = Group::factory()->create(['teacher_id' => $teacher->id]);
        $course = Course::query()->create(['name' => 'English', 'code' => 'EN-1']);

        return [$group, $course, $teacher];
    }

    private function createLesson(Group $group, Course $course, User $teacher, string $start): Lesson
    {
        $startAt = Carbon::parse($start);

        return Lesson::query()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => $startAt,
            'end_time' => $startAt->copy()->addHour(),
            'status' => Lesson::STATUS_SCHEDULED,
            'is_closed' => false,
        ]);
    }
}
