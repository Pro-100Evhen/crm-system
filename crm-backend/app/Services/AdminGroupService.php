<?php

namespace App\Services;

use App\Models\Group;
use App\Models\GroupEnrollmentHistory;
use App\Models\User;
use App\Services\Chat\GroupChatProvisioningService;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdminGroupService
{
    public function __construct(
        private readonly GroupChatProvisioningService $groupChatProvisioning,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): Group
    {
        return DB::transaction(function () use ($data): Group {
            $studentIds = $this->normalizeStudentIds($data['student_ids'] ?? []);

            $group = Group::query()->create([
                'name' => $data['name'],
                'teacher_id' => (int) $data['teacher_id'],
                'max_students' => (int) ($data['max_students'] ?? 20),
                'progress' => 0,
                'status' => $data['status'] ?? Group::STATUS_PENDING,
            ]);

            if ($studentIds !== []) {
                $this->syncStudents($group, $studentIds);
            }

            $group->refresh()->loadCount(['activeStudents as students_count']);
            $this->assertActiveStatusAllowed($group, (string) $group->status);

            return $group->fresh(['teacher:id,name', 'students'])->loadCount(['activeStudents as students_count']);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Group $group, array $data): Group
    {
        if ($group->isArchived()) {
            throw ValidationException::withMessages([
                'group' => ['Архівні групи не можна редагувати.'],
            ]);
        }

        return DB::transaction(function () use ($group, $data): Group {
            $payload = [];

            if (array_key_exists('name', $data)) {
                $payload['name'] = $data['name'];
            }

            if (array_key_exists('teacher_id', $data)) {
                $payload['teacher_id'] = (int) $data['teacher_id'];
            }

            if (array_key_exists('max_students', $data)) {
                $payload['max_students'] = (int) $data['max_students'];
            }

            if (array_key_exists('status', $data)) {
                $payload['status'] = $data['status'];
            }

            if ($payload !== []) {
                $group->update($payload);
            }

            if (array_key_exists('student_ids', $data)) {
                $this->syncStudents($group, $this->normalizeStudentIds($data['student_ids']));
            }

            $group->refresh()->loadCount(['activeStudents as students_count']);

            $targetStatus = (string) ($data['status'] ?? $group->status);

            if (
                $targetStatus === Group::STATUS_ACTIVE
                && $group->status === Group::STATUS_ACTIVE
                && ! $group->isRosterComplete()
                && ! (array_key_exists('status', $data) && $data['status'] === Group::STATUS_ACTIVE)
            ) {
                $targetStatus = Group::STATUS_PENDING;
            }

            $this->assertActiveStatusAllowed($group, $targetStatus);

            if ($targetStatus === Group::STATUS_ACTIVE && $group->status !== Group::STATUS_ACTIVE) {
                $group->update(['status' => Group::STATUS_ACTIVE]);
            } elseif ($targetStatus === Group::STATUS_PENDING && $group->status !== Group::STATUS_PENDING) {
                $group->update(['status' => Group::STATUS_PENDING]);
            }

            $group = $group->fresh(['teacher:id,name', 'students'])->loadCount(['activeStudents as students_count']);
            $this->groupChatProvisioning->syncClassChatForGroup($group);

            return $group;
        });
    }

    /**
     * @param  list<int>  $studentIds
     */
    private function syncStudents(Group $group, array $studentIds): void
    {
        if ($studentIds === []) {
            $currentActiveIds = $group->activeStudents()->pluck('users.id')->all();
            foreach ($currentActiveIds as $studentId) {
                $this->archiveStudentPivot($group, (int) $studentId);
            }

            return;
        }

        $existingCount = User::students()->whereIn('id', $studentIds)->count();
        if ($existingCount !== count($studentIds)) {
            throw ValidationException::withMessages([
                'student_ids' => ['Один або кілька студентів не знайдено.'],
            ]);
        }

        $currentActiveIds = $group->activeStudents()->pluck('users.id')->map(fn ($id) => (int) $id)->all();
        $targetIds = array_values(array_unique(array_map('intval', $studentIds)));

        foreach (array_diff($currentActiveIds, $targetIds) as $removedId) {
            $this->archiveStudentPivot($group, $removedId);
        }

        foreach ($targetIds as $studentId) {
            if (in_array($studentId, $currentActiveIds, true)) {
                continue;
            }

            $existingPivot = $group->students()->where('users.id', $studentId)->exists();

            if ($existingPivot) {
                $group->students()->updateExistingPivot($studentId, [
                    'membership_status' => 'active',
                    'left_at' => null,
                ]);
            } else {
                $group->students()->attach($studentId, [
                    'grade' => 0,
                    'membership_status' => 'active',
                ]);

                GroupEnrollmentHistory::query()->create([
                    'student_id' => $studentId,
                    'from_group_id' => null,
                    'to_group_id' => $group->id,
                    'action' => GroupEnrollmentHistory::ACTION_JOIN,
                    'performed_by' => Auth::id(),
                    'occurred_at' => now(),
                ]);
            }
        }
    }

    private function archiveStudentPivot(Group $group, int $studentId): void
    {
        $group->students()->updateExistingPivot($studentId, [
            'membership_status' => 'archived',
            'left_at' => now(),
        ]);

        GroupEnrollmentHistory::query()->create([
            'student_id' => $studentId,
            'from_group_id' => $group->id,
            'to_group_id' => null,
            'action' => GroupEnrollmentHistory::ACTION_ARCHIVE,
            'performed_by' => Auth::id(),
            'occurred_at' => now(),
        ]);
    }

    /**
     * @return list<int>
     */
    private function normalizeStudentIds(mixed $studentIds): array
    {
        if (! is_array($studentIds)) {
            return [];
        }

        return array_values(array_unique(array_map('intval', $studentIds)));
    }

    private function assertActiveStatusAllowed(Group $group, string $status): void
    {
        if ($status !== Group::STATUS_ACTIVE) {
            return;
        }

        if ($group->teacher_id === null) {
            throw ValidationException::withMessages([
                'teacher_id' => ['Для активної групи потрібен викладач.'],
            ]);
        }

        if (! $group->isRosterComplete()) {
            throw ValidationException::withMessages([
                'student_ids' => [
                    "Для активної групи потрібно {$group->max_students} студентів (зараз {$group->students_count}).",
                ],
            ]);
        }
    }
}
