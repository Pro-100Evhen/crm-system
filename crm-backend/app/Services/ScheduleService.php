<?php

namespace App\Services;

use App\Models\AttendanceRecord;
use App\Models\Group;
use App\Models\GroupCourse;
use App\Models\Lesson;
use App\Models\User;
use App\Observers\LessonObserver;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class ScheduleService
{
    public function __construct(
        private readonly LessonObserver $lessonObserver,
        private readonly LessonSequenceService $lessonSequence,
        private readonly GroupProgressService $groupProgress,
    ) {}

    private const MAX_BULK_LESSONS = 52;

    private const MAX_WEEKDAYS_PERIOD_DAYS = 366;

    /**
     * @param  array<string, mixed>  $filters
     */
    public function listForAdmin(array $filters = [], int $perPage = 25): LengthAwarePaginator
    {
        return $this->buildListQuery($filters)
            ->paginate(min($perPage, 100));
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function listForTeacher(User $teacher, array $filters = [], int $perPage = 25): LengthAwarePaginator
    {
        return $this->buildListQuery($filters)
            ->where(function (Builder $q) use ($teacher): void {
                $q->where('teacher_id', $teacher->id)
                    ->orWhereHas('group', fn (Builder $g) => $g->where('teacher_id', $teacher->id));
            })
            ->paginate(min($perPage, 100));
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function listForStudent(User $student, array $filters = [], int $perPage = 25): LengthAwarePaginator
    {
        $enrolledGroupIds = $student->enrolledGroups()->pluck('groups.id');

        if ($enrolledGroupIds->isEmpty()) {
            return $this->buildListQuery($filters)->whereRaw('1 = 0')->paginate(min($perPage, 100));
        }

        $query = $this->buildListQuery($filters)->whereIn('group_id', $enrolledGroupIds);

        if (! empty($filters['group_id'])) {
            $groupId = (int) $filters['group_id'];
            if (! $enrolledGroupIds->contains($groupId)) {
                return $this->buildListQuery($filters)->whereRaw('1 = 0')->paginate(min($perPage, 100));
            }
        }

        return $query->paginate(min($perPage, 100));
    }

    /**
     * Список занять з offset (для журналів викладача: 3 останні + кроки 1/3/10/100).
     *
     * @param  array<string, mixed>  $filters
     * @return array{items: Collection<int, Lesson>, offset: int, per_page: int, total: int, has_more_older: bool, has_more_newer: bool}
     */
    public function listSlice(User $teacher, array $filters = [], int $perPage = 3, int $offset = 0): array
    {
        $perPage = max(1, min($perPage, 100));
        $offset = max(0, $offset);

        $query = $this->buildListQuery($filters)
            ->where(function (Builder $q) use ($teacher): void {
                $q->where('teacher_id', $teacher->id)
                    ->orWhereHas('group', fn (Builder $g) => $g->where('teacher_id', $teacher->id));
            });

        $total = (clone $query)->count();
        $items = $query->skip($offset)->take($perPage)->get();

        return [
            'items' => $items,
            'offset' => $offset,
            'per_page' => $perPage,
            'total' => $total,
            'has_more_older' => $offset + $perPage < $total,
            'has_more_newer' => $offset > 0,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function createLesson(array $data): Lesson
    {
        $payload = $this->prepareLessonPayload($data);
        $this->assertGroupCanSchedule((int) $payload['group_id']);
        $this->assertNoTeacherOverlap(
            $payload['teacher_id'],
            $payload['start_time'],
            $payload['end_time'],
        );

        $lesson = Lesson::query()->create($payload);

        if ($lesson->isCancelled()) {
            $this->lessonSequence->freezeCancelledLessonNumber($lesson->fresh());
        }

        $this->lessonSequence->recalculateForGroupCourse($lesson->group_id, $lesson->course_id);
        $this->syncGroupProgress((int) $lesson->group_id);

        return $lesson->fresh(['group', 'course', 'teacher', 'attendanceRecords.student']);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateLesson(Lesson $lesson, array $data): Lesson
    {
        $previousGroupId = (int) $lesson->group_id;
        $previousCourseId = (int) $lesson->course_id;
        $wasCancelled = $lesson->isCancelled();

        $merged = [
            'group_course_id' => $data['group_course_id'] ?? $lesson->group_course_id,
            'group_id' => $data['group_id'] ?? $lesson->group_id,
            'course_id' => $data['course_id'] ?? $lesson->course_id,
            'teacher_id' => array_key_exists('teacher_id', $data) ? $data['teacher_id'] : $lesson->teacher_id,
            'start_time' => $data['start_time'] ?? $lesson->start_time,
            'end_time' => $data['end_time'] ?? $lesson->end_time,
            'cancelled' => array_key_exists('cancelled', $data)
                ? (bool) $data['cancelled']
                : $lesson->isCancelled(),
        ];

        $payload = $this->prepareLessonPayload($merged, $lesson);
        $this->assertNoTeacherOverlap(
            $payload['teacher_id'],
            $payload['start_time'],
            $payload['end_time'],
            $lesson->id,
        );

        $lesson->update($payload);
        $lesson->refresh();

        if (! $wasCancelled && $lesson->isCancelled()) {
            $this->lessonSequence->freezeCancelledLessonNumber($lesson);
        }

        $this->lessonSequence->recalculateAfterLessonMutation(
            (int) $lesson->group_id,
            (int) $lesson->course_id,
            $previousGroupId,
            $previousCourseId,
        );
        $this->syncGroupProgress($previousGroupId, (int) $lesson->group_id);

        return $lesson->fresh(['group', 'course', 'teacher', 'attendanceRecords.student']);
    }

    public function deleteLesson(Lesson $lesson): void
    {
        $groupId = (int) $lesson->group_id;
        $courseId = (int) $lesson->course_id;

        $lesson->delete();

        $this->lessonSequence->recalculateForGroupCourse($groupId, $courseId);
        $this->syncGroupProgress($groupId);
    }

    /**
     * Масове створення за шаблоном (daily / weekly / by_weekdays + end_date).
     *
     * @param  array<string, mixed>  $template
     * @return Collection<int, Lesson>
     */
    public function createLessonsFromTemplate(array $template): Collection
    {
        $template = $this->normalizeBulkTemplate($template);
        $this->assertGroupCanSchedule((int) $template['group_id']);
        $slots = $this->buildBulkLessonSlots($template);

        $basePayload = $this->prepareLessonPayload([
            'group_course_id' => $template['group_course_id'] ?? null,
            'group_id' => $template['group_id'] ?? null,
            'course_id' => $template['course_id'] ?? null,
            'teacher_id' => $template['teacher_id'] ?? null,
            'start_time' => $template['start_time'],
            'end_time' => $template['end_time'],
            'cancelled' => (bool) ($template['cancelled'] ?? false),
        ]);

        $created = new Collection;

        LessonObserver::withoutCreatedNotifications(function () use ($slots, $basePayload, &$created): void {
            DB::transaction(function () use ($slots, $basePayload, &$created): void {
                foreach ($slots as [$slotStart, $slotEnd]) {
                    $this->assertNoTeacherOverlap(
                        $basePayload['teacher_id'],
                        $slotStart,
                        $slotEnd,
                    );

                    $status = $basePayload['status'] === Lesson::STATUS_CANCELLED
                        ? Lesson::STATUS_CANCELLED
                        : Lesson::computeStatusFromTime($slotStart, $slotEnd);

                    $lesson = Lesson::query()->create([
                        'group_course_id' => $basePayload['group_course_id'],
                        'group_id' => $basePayload['group_id'],
                        'course_id' => $basePayload['course_id'],
                        'teacher_id' => $basePayload['teacher_id'],
                        'start_time' => $slotStart,
                        'end_time' => $slotEnd,
                        'status' => $status,
                        'is_closed' => false,
                    ]);

                    $created->push($lesson);
                }
            });
        });

        $created->load(['group', 'course', 'teacher']);

        if ($created->isNotEmpty()) {
            $first = $created->first();
            $this->lessonSequence->recalculateForGroupCourse((int) $first->group_id, (int) $first->course_id);

            $created = Lesson::query()
                ->with(['group', 'course', 'teacher'])
                ->whereIn('id', $created->pluck('id'))
                ->orderBy('start_time')
                ->get();
        }

        $this->lessonObserver->dispatchBulkCreatedNotification($created);
        $this->syncGroupProgress((int) $template['group_id']);

        return $created;
    }

    /**
     * Попередній перегляд слотів bulk без запису в БД.
     *
     * @param  array<string, mixed>  $template
     * @return list<array{start_time: string, end_time: string, has_conflict: bool}>
     */
    public function previewLessonsFromTemplate(array $template): array
    {
        $template = $this->normalizeBulkTemplate($template);
        $slots = $this->buildBulkLessonSlots($template);

        $basePayload = $this->prepareLessonPayload([
            'group_course_id' => $template['group_course_id'] ?? null,
            'group_id' => $template['group_id'] ?? null,
            'course_id' => $template['course_id'] ?? null,
            'teacher_id' => $template['teacher_id'] ?? null,
            'start_time' => $template['start_time'],
            'end_time' => $template['end_time'],
            'cancelled' => (bool) ($template['cancelled'] ?? false),
        ]);

        $teacherId = $basePayload['teacher_id'];

        return array_map(function (array $slot) use ($teacherId): array {
            [$slotStart, $slotEnd] = $slot;

            return [
                'start_time' => $slotStart->toIso8601String(),
                'end_time' => $slotEnd->toIso8601String(),
                'has_conflict' => $this->teacherHasOverlap($teacherId, $slotStart, $slotEnd),
            ];
        }, $slots);
    }

    /**
     * @param  array<string, mixed>  $template
     * @return array<string, mixed>
     */
    private function normalizeBulkTemplate(array $template): array
    {
        $repeat = $template['repeat'] ?? [];

        if (
            ($repeat['period'] ?? null) === 'month'
            && $this->normalizeWeekdays($repeat['by_weekdays'] ?? null) !== []
        ) {
            $start = Carbon::parse($template['start_time']);
            $repeat['end_date'] = $start->copy()->addMonth()->subDay()->toDateString();
        }

        $template['repeat'] = $repeat;

        return $template;
    }

    /**
     * @param  array<string, mixed>  $template
     * @return list<array{0: Carbon, 1: Carbon}>
     */
    private function buildBulkLessonSlots(array $template): array
    {
        $repeat = $template['repeat'] ?? [];
        $byWeekdays = $this->normalizeWeekdays($repeat['by_weekdays'] ?? null);

        if ($byWeekdays !== []) {
            $slots = $this->buildWeekdaySlots(
                Carbon::parse($template['start_time']),
                Carbon::parse($template['end_time']),
                $repeat,
                $byWeekdays,
            );
        } else {
            $slots = $this->buildLegacyRepeatSlots(
                Carbon::parse($template['start_time']),
                Carbon::parse($template['end_time']),
                $repeat,
            );
        }

        return $this->enforceBulkSlotLimits($slots);
    }

    /**
     * @param  list<int>  $weekdays  ISO-8601: 1 = Mon … 7 = Sun
     * @param  array<string, mixed>  $repeat
     * @return list<array{0: Carbon, 1: Carbon}>
     */
    private function buildWeekdaySlots(
        Carbon $start,
        Carbon $end,
        array $repeat,
        array $weekdays,
    ): array {
        $durationMinutes = (int) $start->diffInMinutes($end);

        if ($durationMinutes <= 0) {
            abort(422, 'Час закінчення має бути пізніше за час початку.');
        }

        $periodStart = $start->copy()->startOfDay();
        $periodEnd = $this->resolveWeekdayPeriodEnd($start, $repeat);

        if ($periodEnd->lt($periodStart)) {
            abort(422, 'Дата закінчення періоду має бути не раніше за дату початку.');
        }

        if ($periodStart->diffInDays($periodEnd) > self::MAX_WEEKDAYS_PERIOD_DAYS) {
            abort(422, 'Період генерації занадто довгий (максимум '.self::MAX_WEEKDAYS_PERIOD_DAYS.' днів).');
        }

        $slots = [];
        $cursor = $periodStart->copy();

        while ($cursor->lte($periodEnd)) {
            if (in_array($cursor->isoWeekday(), $weekdays, true)) {
                $slotStart = $cursor->copy()->setTime(
                    $start->hour,
                    $start->minute,
                    $start->second,
                );
                $slots[] = [$slotStart, $slotStart->copy()->addMinutes($durationMinutes)];
            }

            $cursor->addDay();
        }

        if (isset($repeat['count'])) {
            $maxCount = max(1, min((int) $repeat['count'], self::MAX_BULK_LESSONS));
            $slots = array_slice($slots, 0, $maxCount);
        }

        return $slots;
    }

    /**
     * @param  array<string, mixed>  $repeat
     * @return list<array{0: Carbon, 1: Carbon}>
     */
    private function buildLegacyRepeatSlots(Carbon $start, Carbon $end, array $repeat): array
    {
        $frequency = $repeat['frequency'] ?? 'weekly';
        $count = max(1, min((int) ($repeat['count'] ?? 1), self::MAX_BULK_LESSONS));
        $interval = max(1, (int) ($repeat['interval'] ?? 1));
        $durationMinutes = (int) $start->diffInMinutes($end);

        if ($durationMinutes <= 0) {
            abort(422, 'Час закінчення має бути пізніше за час початку.');
        }

        $slots = [];

        for ($i = 0; $i < $count; $i++) {
            $slotStart = match ($frequency) {
                'daily' => $start->copy()->addDays($i * $interval),
                default => $start->copy()->addWeeks($i * $interval),
            };
            $slots[] = [$slotStart, $slotStart->copy()->addMinutes($durationMinutes)];
        }

        return $slots;
    }

    /**
     * @return list<int>
     */
    private function normalizeWeekdays(mixed $raw): array
    {
        if (! is_array($raw)) {
            return [];
        }

        $weekdays = array_values(array_unique(array_map('intval', $raw)));
        sort($weekdays);

        return array_values(array_filter(
            $weekdays,
            fn (int $day): bool => $day >= 1 && $day <= 7,
        ));
    }

    /**
     * @param  list<array{0: Carbon, 1: Carbon}>  $slots
     * @return list<array{0: Carbon, 1: Carbon}>
     */
    private function enforceBulkSlotLimits(array $slots): array
    {
        if ($slots === []) {
            abort(422, 'За вказаними параметрами не знайдено жодного заняття для створення.');
        }

        if (count($slots) > self::MAX_BULK_LESSONS) {
            abort(422, 'Занадто багато занять для одного запиту (максимум '.self::MAX_BULK_LESSONS.').');
        }

        return $slots;
    }

    /**
     * @param  array<int, array<string, mixed>>  $records
     * @return Collection<int, AttendanceRecord>
     */
    public function markAttendance(Lesson $lesson, array $records): Collection
    {
        if ($lesson->isCancelled()) {
            abort(403, 'Заняття скасовано. Редагування відвідуваності заборонено.');
        }

        $lesson->loadMissing('group.students');
        $allowedStudentIds = $lesson->group->students->pluck('id')->map(fn ($id) => (int) $id)->all();

        return DB::transaction(function () use ($lesson, $records, $allowedStudentIds) {
            $saved = new Collection;

            foreach ($records as $row) {
                $studentId = (int) ($row['student_id'] ?? 0);
                if (! in_array($studentId, $allowedStudentIds, true)) {
                    abort(422, "Студент #{$studentId} не належить до групи цього заняття.");
                }

                $status = $row['status'] ?? AttendanceRecord::STATUS_PRESENT;
                if (! in_array($status, AttendanceRecord::STATUSES, true)) {
                    abort(422, 'Некоректний статус відвідуваності.');
                }

                $grade = null;
                if (array_key_exists('grade', $row) && $row['grade'] !== null && $row['grade'] !== '') {
                    $grade = (int) $row['grade'];
                }

                $record = AttendanceRecord::query()->updateOrCreate(
                    [
                        'lesson_id' => $lesson->id,
                        'student_id' => $studentId,
                    ],
                    [
                        'status' => $status,
                        'grade' => $grade,
                        'notes' => $row['notes'] ?? null,
                    ],
                );

                $saved->push($record);
            }

            return $saved->load('student');
        });
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function buildListQuery(array $filters): Builder
    {
        $query = $this->baseQuery($filters)
            ->with([
                'group' => fn ($q) => $q->withCount('activeStudents'),
                'course',
                'teacher:id,name,email',
                'attendanceRecords.student',
            ]);

        $sort = ($filters['sort'] ?? 'asc') === 'desc' ? 'desc' : 'asc';

        return $query->orderBy('start_time', $sort);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function baseQuery(array $filters): Builder
    {
        $query = Lesson::query();

        if (! empty($filters['group_id'])) {
            $query->where('group_id', (int) $filters['group_id']);
        }

        if (! empty($filters['teacher_id'])) {
            $query->forEffectiveTeacher((int) $filters['teacher_id']);
        }

        if (! empty($filters['course_id'])) {
            $query->where('course_id', (int) $filters['course_id']);
        }

        if (! empty($filters['group_course_id'])) {
            $query->where('group_course_id', (int) $filters['group_course_id']);
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['lesson_date'])) {
            $day = Carbon::parse($filters['lesson_date'])->startOfDay();
            $query->whereBetween('start_time', [$day, $day->copy()->endOfDay()]);
        }

        if (! empty($filters['from'])) {
            $query->where('start_time', '>=', Carbon::parse($filters['from']));
        }

        if (! empty($filters['to'])) {
            $query->where('end_time', '<=', Carbon::parse($filters['to']));
        }

        if (! empty($filters['only_past'])) {
            $query->where('start_time', '<', Carbon::now());
        }

        if (! empty($filters['exclude_cancelled'])) {
            $query->where('status', '!=', Lesson::STATUS_CANCELLED);
        }

        return $query;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function prepareLessonPayload(array $data, ?Lesson $existing = null): array
    {
        $groupCourse = $this->resolveGroupCourse($data, $existing);
        $group = $groupCourse->group ?? Group::query()->findOrFail($groupCourse->group_id);
        $start = Carbon::parse($data['start_time'] ?? $existing?->start_time);
        $end = Carbon::parse($data['end_time'] ?? $existing?->end_time);

        if ($end->lte($start)) {
            abort(422, 'Час закінчення має бути пізніше за час початку.');
        }

        $teacherId = array_key_exists('teacher_id', $data)
            ? ($data['teacher_id'] !== null ? (int) $data['teacher_id'] : null)
            : ($existing?->teacher_id ?? $group->teacher_id);

        $cancelled = false;
        if (array_key_exists('cancelled', $data)) {
            $cancelled = (bool) $data['cancelled'];
        } elseif ($existing !== null) {
            $cancelled = $existing->isCancelled();
        } elseif (isset($data['status']) && $data['status'] === Lesson::STATUS_CANCELLED) {
            $cancelled = true;
        }

        $status = $cancelled
            ? Lesson::STATUS_CANCELLED
            : Lesson::computeStatusFromTime($start, $end);

        return [
            'group_course_id' => (int) $groupCourse->id,
            'group_id' => (int) $groupCourse->group_id,
            'course_id' => (int) $groupCourse->course_id,
            'teacher_id' => $teacherId,
            'start_time' => $start,
            'end_time' => $end,
            'status' => $status,
            'is_closed' => false,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function resolveGroupCourse(array $data, ?Lesson $existing = null): GroupCourse
    {
        if (! empty($data['group_course_id'])) {
            $groupCourse = GroupCourse::query()->find((int) $data['group_course_id']);
        } elseif (! empty($data['group_id']) && ! empty($data['course_id'])) {
            $groupCourse = GroupCourse::query()
                ->where('group_id', (int) $data['group_id'])
                ->where('course_id', (int) $data['course_id'])
                ->first();
        } elseif ($existing?->group_course_id !== null) {
            $groupCourse = GroupCourse::query()->find($existing->group_course_id);
        } else {
            abort(422, 'Оберіть курс у групі (group_course_id).');
        }

        if ($groupCourse === null) {
            abort(422, 'Спочатку привʼяжіть курс до групи.');
        }

        if ($groupCourse->isArchived()) {
            abort(422, 'Неможливо додати заняття до архівного курсу групи.');
        }

        return $groupCourse;
    }

    private function resolveWeekdayPeriodEnd(Carbon $start, array $repeat): Carbon
    {
        if (($repeat['period'] ?? null) === 'month') {
            return $start->copy()->addMonth()->subDay()->endOfDay();
        }

        if (empty($repeat['end_date'])) {
            abort(422, 'Вкажіть дату закінчення періоду або оберіть період «1 місяць».');
        }

        return Carbon::parse($repeat['end_date'])->endOfDay();
    }

    private function teacherHasOverlap(
        ?int $teacherId,
        Carbon|string $startTime,
        Carbon|string $endTime,
        ?int $exceptLessonId = null,
    ): bool {
        if ($teacherId === null) {
            return false;
        }

        $start = $startTime instanceof Carbon ? $startTime : Carbon::parse($startTime);
        $end = $endTime instanceof Carbon ? $endTime : Carbon::parse($endTime);

        return Lesson::query()
            ->where('teacher_id', $teacherId)
            ->where('status', '!=', Lesson::STATUS_CANCELLED)
            ->when($exceptLessonId !== null, fn (Builder $q) => $q->where('id', '!=', $exceptLessonId))
            ->where('start_time', '<', $end)
            ->where('end_time', '>', $start)
            ->exists();
    }

    private function assertNoTeacherOverlap(
        ?int $teacherId,
        Carbon|string $startTime,
        Carbon|string $endTime,
        ?int $exceptLessonId = null,
    ): void {
        if ($this->teacherHasOverlap($teacherId, $startTime, $endTime, $exceptLessonId)) {
            abort(422, 'У викладача вже є заняття в цей час.');
        }
    }

    private function assertGroupCanSchedule(int $groupId): void
    {
        $group = Group::query()->withCount('students')->findOrFail($groupId);

        if (! $group->canScheduleLessons()) {
            abort(422, 'Розклад можна створювати лише для активних груп із повним складом студентів.');
        }
    }

    private function syncGroupProgress(int ...$groupIds): void
    {
        foreach (array_unique(array_filter($groupIds)) as $groupId) {
            $this->groupProgress->recalculateAndSave($groupId);
        }
    }
}
