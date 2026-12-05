<?php

namespace App\Services;

use App\Models\Group;
use App\Models\GroupCourse;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\DB;

class StudentLifecycleService
{
    public function __construct(
        private readonly StudentAccessService $studentAccessService,
        private readonly GroupRosterMetricsService $rosterMetrics,
    ) {}

    /**
     * @return array{
     *     student: array<string, mixed>,
     *     current_group: array<string, mixed>|null,
     *     current_group_course: array<string, mixed>|null,
     *     past_groups: array<int, array<string, mixed>>,
     *     attendance_history: list<array<string, mixed>>
     * }
     */
    public function getStudentLifecycle(int $id, User $actor): array
    {
        $student = User::students()
            ->select([
                'id',
                'name',
                'email',
                'phone',
                'status',
                'additional_info',
                'social_media',
                'tuition_fee',
                'is_password_reset_required',
                'created_at',
                'updated_at',
            ])
            ->find($id);

        if (! $student) {
            throw new ModelNotFoundException('Student not found.');
        }

        $this->assertCanViewStudent($actor, $student->id);

        $history = DB::table('group_student as gs')
            ->join('groups as g', 'g.id', '=', 'gs.group_id')
            ->leftJoin('users as u', 'u.id', '=', 'g.teacher_id')
            ->where('gs.student_id', $student->id)
            ->orderByDesc('gs.created_at')
            ->select([
                'g.id as group_id',
                'g.name as group_name',
                'g.status as group_status',
                'g.progress as group_progress',
                'g.max_students',
                'g.teacher_id',
                'u.name as teacher_name',
                'u.email as teacher_email',
                'gs.grade',
                'gs.created_at as enrolled_at',
                'gs.updated_at as pivot_updated_at',
                DB::raw(
                    '(SELECT COUNT(*) FROM group_student gs2'
                    ." WHERE gs2.group_id = g.id AND gs2.membership_status = 'active') as students_count",
                ),
            ])
            ->get()
            ->map(function (object $row): array {
                return [
                    'id' => (int) $row->group_id,
                    'name' => $row->group_name,
                    'status' => $row->group_status,
                    'progress' => (int) $row->group_progress,
                    'max_students' => (int) $row->max_students,
                    'students_count' => (int) $row->students_count,
                    'grade' => (int) $row->grade,
                    'enrolled_at' => $row->enrolled_at,
                    'updated_at' => $row->pivot_updated_at,
                    'teacher' => $row->teacher_id ? [
                        'id' => (int) $row->teacher_id,
                        'name' => $row->teacher_name,
                        'email' => $row->teacher_email,
                    ] : null,
                ];
            })
            ->values();

        $currentGroup = $history->first();
        $attendanceHistory = $this->resolveAttendanceHistory($student, $currentGroup);

        return [
            'student' => [
                'id' => $student->id,
                'name' => $student->name,
                'email' => $student->email,
                'phone' => $student->phone,
                'status' => $student->status,
                'additional_info' => $student->additional_info,
                'social_media' => $student->social_media,
                'tuition_fee' => $student->tuition_fee,
                'is_password_reset_required' => $student->is_password_reset_required,
                'created_at' => $student->created_at?->toIso8601String(),
                'updated_at' => $student->updated_at?->toIso8601String(),
            ],
            'current_group' => $currentGroup,
            'current_group_course' => $this->resolveCurrentGroupCourse($currentGroup),
            'past_groups' => $history->slice(1)->values()->all(),
            'attendance_history' => $attendanceHistory,
        ];
    }

    /**
     * @param  array<string, mixed>|null  $currentGroup
     * @return list<array<string, mixed>>
     */
    private function resolveAttendanceHistory(User $student, ?array $currentGroup): array
    {
        if ($currentGroup === null) {
            return [];
        }

        $group = Group::query()->find((int) $currentGroup['id']);

        if (! $group instanceof Group) {
            return [];
        }

        return $this->rosterMetrics
            ->studentAttendanceHistory($student, $group)
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>|null  $currentGroup
     * @return array<string, mixed>|null
     */
    private function resolveCurrentGroupCourse(?array $currentGroup): ?array
    {
        if ($currentGroup === null) {
            return null;
        }

        $groupCourses = GroupCourse::query()
            ->with(['course:id,name,code,color,category,level'])
            ->withCount([
                'lessons',
                'lessons as lessons_completed_count' => static function (Builder $query): void {
                    $query->where('status', Lesson::STATUS_COMPLETED)
                        ->where('is_closed', false);
                },
            ])
            ->where('group_id', (int) $currentGroup['id'])
            ->notArchived()
            ->orderByDesc('created_at')
            ->get();

        if ($groupCourses->isEmpty()) {
            return null;
        }

        $groupCourse = $groupCourses->first(
            static fn (GroupCourse $row): bool => $row->completionStatus() === GroupCourse::COMPLETION_IN_PROGRESS,
        ) ?? $groupCourses->first();

        if ($groupCourse === null) {
            return null;
        }

        return $this->serializeGroupCourse($groupCourse);
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeGroupCourse(GroupCourse $groupCourse): array
    {
        return [
            'id' => $groupCourse->id,
            'group_id' => $groupCourse->group_id,
            'course_id' => $groupCourse->course_id,
            'starts_on' => $groupCourse->starts_on?->toDateString(),
            'ends_on' => $groupCourse->ends_on?->toDateString(),
            'completion_status' => $groupCourse->completionStatus(),
            'lessons_count' => (int) ($groupCourse->lessons_count ?? 0),
            'lessons_completed_count' => (int) ($groupCourse->lessons_completed_count ?? 0),
            'course' => $groupCourse->course ? [
                'id' => $groupCourse->course->id,
                'name' => $groupCourse->course->name,
                'code' => $groupCourse->course->code,
                'color' => $groupCourse->course->color,
                'category' => $groupCourse->course->category,
                'level' => $groupCourse->course->level,
            ] : null,
        ];
    }

    public function updateStudentSelfProfile(User $actor, int $studentId, array $payload): User
    {
        $student = User::students()
            ->select(['id', 'email', 'phone'])
            ->find($studentId);

        if (! $student) {
            throw new ModelNotFoundException('Student not found.');
        }

        if ($actor->id !== $student->id || ! $actor->isStudent()) {
            throw new AuthorizationException('Доступ заборонено.');
        }

        $updatable = array_intersect_key(
            $payload,
            array_flip(['email', 'phone']),
        );

        if (array_key_exists('phone', $updatable) && is_string($updatable['phone'])) {
            $updatable['phone'] = trim($updatable['phone']) ?: null;
        }

        if ($updatable !== []) {
            $student->update($updatable);
        }

        return $student->fresh()->load('roles');
    }

    public function assertStudentSelf(User $actor, int $studentId): User
    {
        if ($actor->id !== $studentId || ! $actor->isStudent()) {
            throw new AuthorizationException('Доступ заборонено.');
        }

        $student = User::students()->find($studentId);

        if (! $student) {
            throw new ModelNotFoundException('Student not found.');
        }

        return $student;
    }

    public function patchStudent(User $student, array $payload): User
    {
        $updatable = array_filter(
            $payload,
            static fn (string $key): bool => in_array(
                $key,
                ['status', 'phone', 'email', 'additional_info', 'social_media', 'tuition_fee'],
                true,
            ),
            ARRAY_FILTER_USE_KEY,
        );

        if ($updatable !== []) {
            $student->update($updatable);
        }

        if (array_key_exists('group_id', $payload)) {
            Group::query()->findOrFail((int) $payload['group_id']);
            $student->enrolledGroups()->syncWithoutDetaching([(int) $payload['group_id']]);
        }

        return $student->fresh(['enrolledGroups.teacher']);
    }

    private function assertCanViewStudent(User $actor, int $studentId): void
    {
        $student = User::students()->select(['id'])->find($studentId);
        if (! $student) {
            throw new ModelNotFoundException('Student not found.');
        }

        if (! $this->studentAccessService->canUserViewStudent($actor, $student)) {
            throw new AuthorizationException('Доступ заборонено.');
        }
    }
}
