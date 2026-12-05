<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\Group;
use App\Models\GroupCourse;
use App\Models\Lesson;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class GroupCourseSeeder extends Seeder
{
    /** @var array<string, string> */
    public const GROUP_COURSE_CODES = [
        'English A1' => 'GRP-EN-A1',
        'German A1' => 'GRP-DE-A1',
        'French A2' => 'GRP-FR-A2',
        'Spanish B1' => 'GRP-ES-B1',
        'English B2' => 'GRP-EN-B2',
        'German B2' => 'GRP-DE-B2',
        'French B2' => 'GRP-FR-B2',
        'Italian C1' => 'GRP-IT-C1',
        'English C1' => 'GRP-EN-C1',
    ];

    /**
     * @var list<array{group: string, course: string}>
     */
    private const ACTIVE_BINDINGS = [
        ['group' => 'English A1', 'course' => 'GRP-EN-A1'],
        ['group' => 'German A1', 'course' => 'GRP-DE-A1'],
        ['group' => 'French A2', 'course' => 'GRP-FR-A2'],
        ['group' => 'Spanish B1', 'course' => 'GRP-ES-B1'],
        ['group' => 'English B2', 'course' => 'GRP-EN-B2'],
        ['group' => 'German B2', 'course' => 'GRP-DE-B2'],
        ['group' => 'French B2', 'course' => 'GRP-FR-B2'],
        ['group' => 'Italian C1', 'course' => 'GRP-IT-C1'],
    ];

    /**
     * @var list<array{group: string, course: string, lessons: int}>
     */
    private const ARCHIVED_BINDINGS = [
        ['group' => 'English C1', 'course' => 'GRP-EN-C1', 'lessons' => 10],
        ['group' => 'German A1', 'course' => 'GRP-DE-A1-MATH', 'lessons' => 6],
    ];

    public function run(): void
    {
        if (! \Illuminate\Support\Facades\Schema::hasTable('group_courses')) {
            $this->command?->warn('GroupCourseSeeder: таблиця group_courses відсутня — спочатку php artisan migrate.');

            return;
        }

        $groups = Group::query()->get()->keyBy('name');
        $courses = Course::query()->get()->keyBy('code');
        $createdActive = 0;
        $createdArchived = 0;

        foreach (self::ACTIVE_BINDINGS as $binding) {
            $group = $groups->get($binding['group']);
            $course = $courses->get($binding['course']);

            if ($group === null || $course === null) {
                continue;
            }

            GroupCourse::query()->updateOrCreate(
                [
                    'group_id' => $group->id,
                    'course_id' => $course->id,
                ],
                [
                    'archived_at' => null,
                    'starts_on' => Carbon::now()->subMonths(3)->toDateString(),
                ],
            );
            $createdActive++;
        }

        foreach (self::ARCHIVED_BINDINGS as $binding) {
            $group = $groups->get($binding['group']);
            $course = $courses->get($binding['course']);

            if ($group === null || $course === null) {
                continue;
            }

            $groupCourse = GroupCourse::query()->updateOrCreate(
                [
                    'group_id' => $group->id,
                    'course_id' => $course->id,
                ],
                [
                    'starts_on' => Carbon::now()->subMonths(8)->toDateString(),
                    'ends_on' => Carbon::now()->subMonths(2)->toDateString(),
                    'archived_at' => Carbon::now()->subMonths(2),
                ],
            );

            $this->seedArchivedLessons($groupCourse, $group, $course, $binding['lessons']);
            $createdArchived++;
        }

        $this->syncActiveLessonCourses($groups, $courses);

        $this->command?->info(
            "GroupCourseSeeder: {$createdActive} активних привʼязок, {$createdArchived} архівних курсів у групах.",
        );
    }

    /**
     * Підтягує course_id / group_course_id у заняттях активних груп після оновлення сидів.
     *
     * @param  \Illuminate\Support\Collection<string, Group>  $groups
     * @param  \Illuminate\Support\Collection<string, Course>  $courses
     */
    private function syncActiveLessonCourses($groups, $courses): void
    {
        foreach (self::ACTIVE_BINDINGS as $binding) {
            $group = $groups->get($binding['group']);
            $course = $courses->get($binding['course']);

            if ($group === null || $course === null) {
                continue;
            }

            $groupCourse = GroupCourse::query()
                ->where('group_id', $group->id)
                ->where('course_id', $course->id)
                ->first();

            if ($groupCourse === null) {
                continue;
            }

            Lesson::query()
                ->where('group_id', $group->id)
                ->where(function ($query) use ($groupCourse): void {
                    $query
                        ->whereNull('group_course_id')
                        ->orWhere('group_course_id', '!=', $groupCourse->id);
                })
                ->whereDoesntHave('groupCourse', fn ($query) => $query->whereNotNull('archived_at'))
                ->update([
                    'course_id' => $course->id,
                    'group_course_id' => $groupCourse->id,
                ]);
        }
    }

    private function seedArchivedLessons(
        GroupCourse $groupCourse,
        Group $group,
        Course $course,
        int $lessonCount,
    ): void {
        if ($groupCourse->lessons()->exists()) {
            return;
        }

        $teacherId = $group->teacher_id;
        $start = Carbon::now()->subMonths(7)->startOfMonth()->setTime(11, 0);

        for ($index = 0; $index < $lessonCount; $index++) {
            $lessonStart = $start->copy()->addWeeks($index);
            $lessonEnd = $lessonStart->copy()->addMinutes(90);

            Lesson::query()->create([
                'group_id' => $group->id,
                'course_id' => $course->id,
                'group_course_id' => $groupCourse->id,
                'teacher_id' => $teacherId,
                'start_time' => $lessonStart,
                'end_time' => $lessonEnd,
                'status' => Lesson::STATUS_COMPLETED,
                'is_closed' => false,
            ]);
        }
    }
}
