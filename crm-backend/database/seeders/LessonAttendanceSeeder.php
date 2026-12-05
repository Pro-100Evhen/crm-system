<?php

namespace Database\Seeders;

use App\Models\AttendanceRecord;
use App\Models\Course;
use App\Models\Group;
use App\Models\GroupCourse;
use App\Models\Lesson;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class LessonAttendanceSeeder extends Seeder
{
    /** Цільовий % відвідуваності (present+late) по місяцях, від найстарішого до поточного. */
    private const MONTHLY_ATTENDANCE_TARGETS = [72, 74, 76, 79, 82, 85];

    /** Код курсу для кожної групи (1:1, унікальний колір курсу). */
    private const GROUP_COURSE_MAP = GroupCourseSeeder::GROUP_COURSE_CODES;

    public function run(): void
    {
        if (! \Illuminate\Support\Facades\Schema::hasTable('lessons')) {
            return;
        }

        $courses = Course::query()->get()->keyBy('code');
        $anchor = Carbon::now()->startOfMonth();
        $groups = Group::query()
            ->with('students')
            ->whereIn('status', ['active', 'pending', 'finished'])
            ->get();

        if ($groups->isEmpty()) {
            $this->command?->warn('LessonAttendanceSeeder: групи відсутні.');

            return;
        }

        $createdLessons = 0;
        $createdRecords = 0;

        foreach ($groups as $group) {
            $students = $group->students;
            if ($students->isEmpty()) {
                continue;
            }

            $course = $this->resolveCourseForGroup($group, $courses);
            if ($course === null) {
                continue;
            }

            $groupCourse = GroupCourse::query()
                ->where('group_id', $group->id)
                ->where('course_id', $course->id)
                ->first();

            if ($groupCourse === null) {
                $groupCourse = GroupCourse::query()->create([
                    'group_id' => $group->id,
                    'course_id' => $course->id,
                ]);
            }

            if ($groupCourse->isArchived()) {
                continue;
            }

            $teacherId = $group->teacher_id;

            for ($monthOffset = 5; $monthOffset >= 0; $monthOffset--) {
                $month = $anchor->copy()->subMonths($monthOffset);
                $targetPercent = self::MONTHLY_ATTENDANCE_TARGETS[5 - $monthOffset];

                $cursor = $month->copy()->startOfMonth();
                $monthEnd = $month->copy()->endOfMonth();

                while ($cursor->lte($monthEnd)) {
                    if (! in_array($cursor->dayOfWeek, [Carbon::MONDAY, Carbon::WEDNESDAY], true)) {
                        $cursor->addDay();

                        continue;
                    }

                    $startTime = $cursor->copy()->setTime(10, 0);
                    $endTime = $startTime->copy()->addMinutes(90);

                    if ($startTime->gt(Carbon::now())) {
                        $cursor->addDay();

                        continue;
                    }

                    $lesson = Lesson::create([
                        'group_id' => $group->id,
                        'course_id' => $course->id,
                        'group_course_id' => $groupCourse->id,
                        'teacher_id' => $teacherId,
                        'start_time' => $startTime,
                        'end_time' => $endTime,
                        'status' => Lesson::STATUS_COMPLETED,
                        'is_closed' => false,
                    ]);
                    $createdLessons++;

                    foreach ($students as $student) {
                        $status = $this->pickStatus($targetPercent);
                        AttendanceRecord::create([
                            'lesson_id' => $lesson->id,
                            'student_id' => $student->id,
                            'status' => $status,
                        ]);
                        $createdRecords++;
                    }

                    $cursor->addDay();
                }
            }
        }

        $this->command?->info(
            "LessonAttendanceSeeder: {$createdLessons} занять, {$createdRecords} відміток журналу.",
        );
    }

    private function resolveCourseForGroup(Group $group, $courses): ?Course
    {
        $code = self::GROUP_COURSE_MAP[$group->name] ?? null;

        if ($code !== null && $courses->has($code)) {
            return $courses->get($code);
        }

        return $courses->first();
    }

    private function pickStatus(int $targetAttendancePercent): string
    {
        $roll = rand(1, 100);

        if ($roll <= $targetAttendancePercent) {
            return rand(1, 100) <= 85
                ? AttendanceRecord::STATUS_PRESENT
                : AttendanceRecord::STATUS_LATE;
        }

        return rand(1, 100) <= 80
            ? AttendanceRecord::STATUS_ABSENT
            : AttendanceRecord::STATUS_EXCUSED;
    }
}
