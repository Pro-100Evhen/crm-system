<?php

namespace App\Services;

use App\Models\Group;
use App\Models\GroupEnrollmentHistory;
use App\Models\GroupWaitlistEntry;
use App\Models\User;
use App\Services\Chat\GroupChatProvisioningService;
use App\Support\ManagerNameAbbreviation;
use App\Support\RoleAccess;
use App\Support\StructuredLog;
use App\Support\StudentAdminDisplayName;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class GroupRosterService
{
    public function __construct(
        private readonly GroupRosterMetricsService $metrics,
        private readonly StudentNoteService $studentNoteService,
        private readonly GroupChatProvisioningService $groupChatProvisioning,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function buildManagementPayload(Group $group, ?User $viewer = null): array
    {
        $group->load(['teacher:id,name']);
        $summary = $this->metrics->groupSummary($group);

        $activeStudents = $group->activeStudents()
            ->with('referralManager:id,name')
            ->orderBy('users.name')
            ->get();

        $archivedStudents = $group->archivedStudents()
            ->with('referralManager:id,name')
            ->orderByDesc('group_student.left_at')
            ->get();

        $studentIds = $activeStudents->pluck('id')
            ->merge($archivedStudents->pluck('id'))
            ->unique()
            ->values()
            ->all();

        $noteCounts = $viewer instanceof User
            ? $this->studentNoteService->activeCountsForStudents($studentIds, $viewer)
            : [];

        $hideFinance = $this->shouldHideFinance($viewer);

        $students = $activeStudents
            ->map(fn (User $student) => $this->formatRosterStudent($student, $group, $noteCounts, $hideFinance))
            ->values()
            ->all();

        $archived = $archivedStudents
            ->map(fn (User $student) => $this->formatRosterStudent($student, $group, $noteCounts, $hideFinance))
            ->values()
            ->all();

        $waitlist = GroupWaitlistEntry::query()
            ->with('student:id,name,email,phone,status,tuition_fee')
            ->where('group_id', $group->id)
            ->orderBy('position')
            ->get()
            ->map(fn (GroupWaitlistEntry $entry) => [
                'id' => $entry->id,
                'position' => $entry->position,
                'student' => [
                    'id' => $entry->student->id,
                    'name' => $entry->student->name,
                    'email' => $entry->student->email,
                    'phone' => $entry->student->phone,
                    'status' => $entry->student->status,
                ],
            ])
            ->values()
            ->all();

        return [
            'group' => [
                'id' => $group->id,
                'name' => $group->name,
                'status' => $group->status,
                'max_students' => $group->max_students,
                'progress' => $group->progress,
                'teacher' => $group->teacher ? [
                    'id' => $group->teacher->id,
                    'name' => $group->teacher->name,
                ] : null,
            ],
            'summary' => $summary,
            'students' => $students,
            'archived_students' => $archived,
            'waitlist' => $waitlist,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function studentProfile(Group $group, User $student, ?User $viewer = null): array
    {
        $this->assertStudentInGroup($group, $student);

        $student->loadMissing(['referralManager:id,name']);

        $hideFinance = $this->shouldHideFinance($viewer);
        $metrics = $this->metrics->studentMetrics($student, $group);

        if ($hideFinance) {
            $metrics = $this->stripFinanceFromMetrics($metrics);
        }

        return [
            'student' => $this->studentBaseFields($student, $group, $hideFinance),
            'metrics' => $metrics,
            'attendance_history' => $this->metrics->studentAttendanceHistory($student, $group)->values()->all(),
            'payment_history' => $hideFinance
                ? []
                : $this->metrics->studentPaymentHistory($student)->values()->all(),
            'enrollment_history' => $this->enrollmentHistoryForStudent($student->id, $hideFinance),
            'group_history' => $this->groupHistoryForStudent($student->id),
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    public function updateStudentInGroup(Group $group, User $student, array $payload, User $actor): User
    {
        if (RoleAccess::shouldHideFinance($actor)) {
            unset($payload['monthly_fee'], $payload['tuition_fee']);
        }

        $this->assertGroupEditable($group);

        $notesOnly = array_key_exists('additional_info', $payload)
            && array_diff(array_keys($payload), ['additional_info']) === [];

        if ($notesOnly) {
            $this->assertStudentInGroup($group, $student);
        } else {
            $this->assertStudentActiveInGroup($group, $student);
        }

        $updated = DB::transaction(function () use ($group, $student, $payload, $actor): User {
            $studentFields = array_intersect_key(
                $payload,
                array_flip(['name', 'email', 'phone', 'status', 'additional_info', 'social_media', 'tuition_fee']),
            );

            if ($studentFields !== []) {
                $student->update($studentFields);
            }

            $pivotUpdates = [];
            if (array_key_exists('monthly_fee', $payload)) {
                $before = $this->metrics->resolveMonthlyFee($student, $group);
                $after = $payload['monthly_fee'] !== null ? (float) $payload['monthly_fee'] : null;
                $pivotUpdates['monthly_fee'] = $after;

                if ($before !== $after) {
                    $this->recordHistory(
                        studentId: $student->id,
                        action: GroupEnrollmentHistory::ACTION_TUITION_UPDATE,
                        fromGroupId: $group->id,
                        toGroupId: $group->id,
                        actor: $actor,
                        feeBefore: $before,
                        feeAfter: $after,
                    );
                }
            }

            if ($pivotUpdates !== []) {
                $group->students()->updateExistingPivot($student->id, $pivotUpdates);
            }

            return $student->fresh();
        });

        StructuredLog::domain('group student updated', [
            'groupId' => $group->id,
            'studentId' => $updated->id,
            'userId' => $actor->id,
        ]);

        return $updated;
    }

    public function transferStudent(
        Group $fromGroup,
        User $student,
        Group $toGroup,
        User $actor,
    ): void {
        $this->assertGroupEditable($fromGroup);
        $this->assertGroupEditable($toGroup);
        $this->assertStudentActiveInGroup($fromGroup, $student);

        if ($fromGroup->id === $toGroup->id) {
            throw ValidationException::withMessages([
                'to_group_id' => ['Студента вже зараховано до цієї групи.'],
            ]);
        }

        $activeCount = $toGroup->activeStudents()->count();
        if ($toGroup->max_students > 0 && $activeCount >= $toGroup->max_students) {
            throw ValidationException::withMessages([
                'to_group_id' => ['Цільова група заповнена. Додайте студента до списку очікування.'],
            ]);
        }

        DB::transaction(function () use ($fromGroup, $toGroup, $student, $actor): void {
            $monthlyFee = $this->metrics->resolveMonthlyFee($student, $fromGroup);

            $fromGroup->students()->updateExistingPivot($student->id, [
                'membership_status' => 'archived',
                'left_at' => now(),
            ]);

            $existingOnTarget = $toGroup->students()->where('users.id', $student->id)->exists();

            if ($existingOnTarget) {
                $toGroup->students()->updateExistingPivot($student->id, [
                    'membership_status' => 'active',
                    'left_at' => null,
                    'monthly_fee' => $monthlyFee,
                ]);
            } else {
                $toGroup->students()->attach($student->id, [
                    'grade' => (int) ($student->pivot?->grade ?? 0),
                    'membership_status' => 'active',
                    'monthly_fee' => $monthlyFee,
                ]);
            }

            $this->recordHistory(
                studentId: $student->id,
                action: GroupEnrollmentHistory::ACTION_TRANSFER,
                fromGroupId: $fromGroup->id,
                toGroupId: $toGroup->id,
                actor: $actor,
            );

            $this->promoteWaitlistIfSpotOpened($fromGroup, $actor);
        });

        StructuredLog::domain('group student transferred', [
            'fromGroupId' => $fromGroup->id,
            'toGroupId' => $toGroup->id,
            'studentId' => $student->id,
            'userId' => $actor->id,
        ]);

        $this->groupChatProvisioning->syncClassChatForGroup($fromGroup->fresh());
        $this->groupChatProvisioning->syncClassChatForGroup($toGroup->fresh());
    }

    /**
     * @param  list<int>  $studentIds
     * @param  list<int>  $toGroupIds
     */
    public function bulkTransfer(array $studentIds, Group $fromGroup, int $toGroupId, User $actor): void
    {
        $toGroup = Group::query()->findOrFail($toGroupId);

        foreach ($studentIds as $studentId) {
            $student = User::students()->findOrFail($studentId);
            $this->transferStudent($fromGroup, $student, $toGroup, $actor);
        }
    }

    /**
     * @param  list<int>  $studentIds
     */
    public function bulkUpdateMonthlyFee(Group $group, array $studentIds, float $monthlyFee, User $actor): void
    {
        $this->assertGroupEditable($group);

        DB::transaction(function () use ($group, $studentIds, $monthlyFee, $actor): void {
            foreach ($studentIds as $studentId) {
                /** @var User $student */
                $student = $group->activeStudents()->findOrFail($studentId);

                $before = $this->metrics->resolveMonthlyFee($student, $group);
                $group->students()->updateExistingPivot($student->id, [
                    'monthly_fee' => $monthlyFee,
                ]);

                if ($before !== $monthlyFee) {
                    $this->recordHistory(
                        studentId: $student->id,
                        action: GroupEnrollmentHistory::ACTION_TUITION_UPDATE,
                        fromGroupId: $group->id,
                        toGroupId: $group->id,
                        actor: $actor,
                        feeBefore: $before,
                        feeAfter: $monthlyFee,
                    );
                }
            }
        });

        StructuredLog::domain('group bulk monthly fee updated', [
            'groupId' => $group->id,
            'studentIds' => $studentIds,
            'monthlyFee' => $monthlyFee,
            'actorId' => $actor->id,
        ]);
    }

    public function archiveStudentFromGroup(Group $group, User $student, User $actor): void
    {
        $this->assertGroupEditable($group);
        $this->assertStudentActiveInGroup($group, $student);

        DB::transaction(function () use ($group, $student, $actor): void {
            $group->students()->updateExistingPivot($student->id, [
                'membership_status' => 'archived',
                'left_at' => now(),
            ]);

            $this->recordHistory(
                studentId: $student->id,
                action: GroupEnrollmentHistory::ACTION_ARCHIVE,
                fromGroupId: $group->id,
                toGroupId: null,
                actor: $actor,
            );

            $this->promoteWaitlistIfSpotOpened($group, $actor);
        });

        StructuredLog::domain('group student archived', [
            'groupId' => $group->id,
            'studentId' => $student->id,
            'userId' => $actor->id,
        ]);

        $this->groupChatProvisioning->syncClassChatForGroup($group->fresh());
    }

    public function addToWaitlist(Group $group, User $student): GroupWaitlistEntry
    {
        $this->assertGroupEditable($group);

        if ($group->activeStudents()->where('users.id', $student->id)->exists()) {
            throw ValidationException::withMessages([
                'student_id' => ['Студент уже в активному складі групи.'],
            ]);
        }

        if (GroupWaitlistEntry::query()->where('group_id', $group->id)->where('student_id', $student->id)->exists()) {
            throw ValidationException::withMessages([
                'student_id' => ['Студент уже в списку очікування.'],
            ]);
        }

        $nextPosition = (int) GroupWaitlistEntry::query()
            ->where('group_id', $group->id)
            ->max('position') + 1;

        $entry = GroupWaitlistEntry::query()->create([
            'group_id' => $group->id,
            'student_id' => $student->id,
            'position' => $nextPosition,
        ]);

        StructuredLog::domain('group waitlist added', [
            'groupId' => $group->id,
            'studentId' => $student->id,
            'position' => $nextPosition,
        ]);

        return $entry;
    }

    public function removeFromWaitlist(Group $group, User $student): void
    {
        GroupWaitlistEntry::query()
            ->where('group_id', $group->id)
            ->where('student_id', $student->id)
            ->delete();

        StructuredLog::domain('group waitlist removed', [
            'groupId' => $group->id,
            'studentId' => $student->id,
        ]);
    }

    public function enrollFromWaitlist(Group $group, User $student, User $actor): void
    {
        $this->assertGroupEditable($group);

        $entry = GroupWaitlistEntry::query()
            ->where('group_id', $group->id)
            ->where('student_id', $student->id)
            ->firstOrFail();

        $activeCount = $group->activeStudents()->count();
        if ($group->max_students > 0 && $activeCount >= $group->max_students) {
            throw ValidationException::withMessages([
                'group' => ['Немає вільних місць у групі.'],
            ]);
        }

        DB::transaction(function () use ($group, $student, $entry, $actor): void {
            $existing = $group->students()->where('users.id', $student->id)->exists();

            if ($existing) {
                $group->students()->updateExistingPivot($student->id, [
                    'membership_status' => 'active',
                    'left_at' => null,
                ]);
            } else {
                $group->students()->attach($student->id, [
                    'grade' => 0,
                    'membership_status' => 'active',
                ]);
            }

            $entry->delete();

            $this->recordHistory(
                studentId: $student->id,
                action: GroupEnrollmentHistory::ACTION_JOIN,
                fromGroupId: null,
                toGroupId: $group->id,
                actor: $actor,
                notes: 'Зараховано зі списку очікування',
            );
        });

        StructuredLog::domain('group waitlist enrolled', [
            'groupId' => $group->id,
            'studentId' => $student->id,
            'userId' => $actor->id,
        ]);

        $this->groupChatProvisioning->syncClassChatForGroup($group->fresh());
    }

    private function promoteWaitlistIfSpotOpened(Group $group, User $actor): void
    {
        $group->refresh();
        $activeCount = $group->activeStudents()->count();

        if ($group->max_students <= 0 || $activeCount >= $group->max_students) {
            return;
        }

        $entry = GroupWaitlistEntry::query()
            ->where('group_id', $group->id)
            ->orderBy('position')
            ->first();

        if ($entry === null) {
            return;
        }

        activity('groups')
            ->performedOn($group)
            ->causedBy($actor)
            ->withProperties([
                'event' => 'waitlist_spot_available',
                'student_id' => $entry->student_id,
                'group_id' => $group->id,
            ])
            ->log("У групі «{$group->name}» з'явилось вільне місце. Кандидат у списку очікування: #{$entry->student_id}");
    }

    /**
     * @return array<string, mixed>
     */
    private function formatRosterStudent(
        User $student,
        Group $group,
        array $noteCounts = [],
        bool $hideFinance = false,
    ): array {
        $metrics = $this->metrics->studentMetrics($student, $group);

        $row = [
            ...$this->studentBaseFields($student, $group, $hideFinance),
            'active_notes_count' => (int) ($noteCounts[$student->id] ?? 0),
            'attendance_rate' => $metrics['attendance_rate'],
            'absences_count' => $metrics['absences_count'],
            'payment_status' => $metrics['payment_status'],
            'balance' => $metrics['balance'],
            'monthly_fee' => $metrics['monthly_fee'],
        ];

        return $hideFinance ? $this->stripFinanceFromRosterStudent($row) : $row;
    }

    /**
     * @return array<string, mixed>
     */
    private function studentBaseFields(User $student, Group $group, bool $hideFinance = false): array
    {
        $fields = [
            'id' => $student->id,
            'name' => $student->name,
            'admin_display_name' => StudentAdminDisplayName::format($student),
            'email' => $student->email,
            'phone' => $student->phone,
            'status' => $student->status,
            'additional_info' => $student->additional_info,
            'membership_status' => $student->pivot?->membership_status ?? 'active',
            'grade' => (int) ($student->pivot?->grade ?? 0),
            'monthly_fee' => $this->metrics->resolveMonthlyFee($student, $group),
            'enrolled_at' => $this->formatPivotDate($student->pivot?->created_at),
            'left_at' => $this->formatPivotDate($student->pivot?->left_at),
            'referral_manager' => $this->formatReferralManager($student),
            'parent_contacts' => $this->formatParentContacts($student),
        ];

        return $hideFinance ? $this->stripFinanceFromStudent($fields) : $fields;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function groupHistoryForStudent(int $studentId): array
    {
        return User::query()
            ->findOrFail($studentId)
            ->enrolledGroups()
            ->with('teacher:id,name')
            ->orderByRaw("CASE WHEN group_student.membership_status = 'active' THEN 0 ELSE 1 END")
            ->orderByDesc('group_student.created_at')
            ->get()
            ->map(fn (Group $group) => [
                'id' => $group->id,
                'name' => $group->name,
                'membership_status' => $group->pivot->membership_status ?? 'active',
                'is_current' => ($group->pivot->membership_status ?? 'active') === 'active',
                'enrolled_at' => $this->formatPivotDate($group->pivot->created_at),
                'left_at' => $this->formatPivotDate($group->pivot->left_at),
                'teacher' => $group->teacher ? [
                    'id' => $group->teacher->id,
                    'name' => $group->teacher->name,
                ] : null,
            ])
            ->values()
            ->all();
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function enrollmentHistoryForStudent(int $studentId, bool $hideFinance = false): array
    {
        $rows = GroupEnrollmentHistory::query()
            ->with(['fromGroup:id,name', 'toGroup:id,name', 'performer:id,name'])
            ->where('student_id', $studentId)
            ->orderByDesc('occurred_at')
            ->limit(50)
            ->get()
            ->map(fn (GroupEnrollmentHistory $row) => [
                'id' => $row->id,
                'action' => $row->action,
                'from_group' => $row->fromGroup ? ['id' => $row->fromGroup->id, 'name' => $row->fromGroup->name] : null,
                'to_group' => $row->toGroup ? ['id' => $row->toGroup->id, 'name' => $row->toGroup->name] : null,
                'monthly_fee_before' => $row->monthly_fee_before !== null ? (float) $row->monthly_fee_before : null,
                'monthly_fee_after' => $row->monthly_fee_after !== null ? (float) $row->monthly_fee_after : null,
                'performed_by' => $row->performer ? ['id' => $row->performer->id, 'name' => $row->performer->name] : null,
                'notes' => $row->notes,
                'occurred_at' => $row->occurred_at?->toIso8601String(),
            ])
            ->values()
            ->all();

        if ($hideFinance) {
            return $this->stripFinanceFromEnrollmentHistory($rows);
        }

        return $rows;
    }

    private function shouldHideFinance(?User $viewer): bool
    {
        return $viewer instanceof User && RoleAccess::shouldHideFinance($viewer);
    }

    /**
     * @return array{id: int, name: string, abbreviation: string}|null
     */
    private function formatReferralManager(User $student): ?array
    {
        $manager = $student->referralManager;

        if (! $manager instanceof User) {
            return null;
        }

        return [
            'id' => $manager->id,
            'name' => $manager->name,
            'abbreviation' => ManagerNameAbbreviation::fromName($manager->name),
        ];
    }

    /**
     * @return list<array{full_name: string, phone: string, relationship: string}>
     */
    private function formatParentContacts(User $student): array
    {
        $contacts = $student->parent_contacts;

        if (! is_array($contacts)) {
            return [];
        }

        return collect($contacts)
            ->map(fn (mixed $contact) => is_array($contact) ? [
                'full_name' => trim((string) ($contact['full_name'] ?? '')),
                'phone' => trim((string) ($contact['phone'] ?? '')),
                'relationship' => trim((string) ($contact['relationship'] ?? '')),
            ] : null)
            ->filter(fn (?array $contact) => $contact !== null
                && $contact['full_name'] !== ''
                && $contact['phone'] !== ''
                && $contact['relationship'] !== '')
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>  $metrics
     * @return array<string, mixed>
     */
    private function stripFinanceFromMetrics(array $metrics): array
    {
        unset($metrics['payment_status'], $metrics['balance'], $metrics['monthly_fee']);

        return $metrics;
    }

    /**
     * @param  array<string, mixed>  $student
     * @return array<string, mixed>
     */
    private function stripFinanceFromStudent(array $student): array
    {
        unset($student['monthly_fee']);

        return $student;
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    private function stripFinanceFromRosterStudent(array $row): array
    {
        unset($row['payment_status'], $row['balance'], $row['monthly_fee']);

        return $row;
    }

    /**
     * @param  list<array<string, mixed>>  $rows
     * @return list<array<string, mixed>>
     */
    private function stripFinanceFromEnrollmentHistory(array $rows): array
    {
        return array_map(static function (array $row): array {
            unset($row['monthly_fee_before'], $row['monthly_fee_after']);

            return $row;
        }, $rows);
    }

    private function formatPivotDate(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }

        if ($value instanceof \DateTimeInterface) {
            return Carbon::instance($value)->toIso8601String();
        }

        return Carbon::parse((string) $value)->toIso8601String();
    }

    private function recordHistory(
        int $studentId,
        string $action,
        ?int $fromGroupId,
        ?int $toGroupId,
        User $actor,
        ?float $feeBefore = null,
        ?float $feeAfter = null,
        ?string $notes = null,
    ): void {
        GroupEnrollmentHistory::query()->create([
            'student_id' => $studentId,
            'from_group_id' => $fromGroupId,
            'to_group_id' => $toGroupId,
            'action' => $action,
            'monthly_fee_before' => $feeBefore,
            'monthly_fee_after' => $feeAfter,
            'performed_by' => $actor->id,
            'notes' => $notes,
            'occurred_at' => now(),
        ]);
    }

    private function assertGroupEditable(Group $group): void
    {
        if ($group->isArchived()) {
            throw ValidationException::withMessages([
                'group' => ['Архівні групи не можна редагувати.'],
            ]);
        }
    }

    private function assertStudentInGroup(Group $group, User $student): void
    {
        if (! $group->students()->where('users.id', $student->id)->exists()) {
            throw ValidationException::withMessages([
                'student' => ['Студент не належить до цієї групи.'],
            ]);
        }
    }

    private function assertStudentActiveInGroup(Group $group, User $student): void
    {
        $exists = $group->activeStudents()->where('users.id', $student->id)->exists();

        if (! $exists) {
            throw ValidationException::withMessages([
                'student' => ['Студент не в активному складі групи.'],
            ]);
        }
    }
}
