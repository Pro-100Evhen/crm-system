<?php

namespace App\Services;

use App\Http\Resources\StudentNoteResource;
use App\Models\StudentNote;
use App\Models\User;
use App\Support\StructuredLog;
use App\Support\StudentNoteAudience;
use App\Support\StudentNotePresenter;
use Illuminate\Validation\ValidationException;

class StudentNoteService
{
    public function __construct(
        private readonly StudentAccessService $studentAccessService,
        private readonly StudentNoteLegacyMigrator $legacyMigrator,
        private readonly StudentNoteAudience $audience,
        private readonly StudentNoteNotificationService $notifications,
    ) {}

    /**
     * @return array{grouped: array<string, list<array<string, mixed>>>, active_count: int}
     */
    public function listGroupedByType(User $student, User $viewer): array
    {
        $this->assertCanView($viewer, $student);

        $this->legacyMigrator->migrateIfNeeded($student, $viewer);

        $notes = StudentNote::query()
            ->with('creator:id,name')
            ->where('student_id', $student->id)
            ->orderByDesc('updated_at')
            ->get()
            ->filter(fn (StudentNote $note) => $this->audience->isVisibleTo($viewer, $note))
            ->values();

        return [
            'grouped' => StudentNotePresenter::groupByType($notes),
            'active_count' => $notes->where('is_active', true)->count(),
        ];
    }

    /**
     * @param  list<int>  $studentIds
     * @return array<int, int>
     */
    public function activeCountsForStudents(array $studentIds, User $viewer): array
    {
        return $this->audience->activeCountsForStudents($studentIds, $viewer);
    }

    /**
     * @param  array{
     *     body: string,
     *     type: string,
     *     color?: string|null,
     *     is_active?: bool,
     *     audience_roles?: list<string>|null,
     *     audience_user_ids?: list<int>|null,
     * }  $payload
     */
    public function create(User $student, array $payload, User $actor): array
    {
        $this->assertCanManage($actor, $student);

        $body = $this->normalizedBody($payload['body']);

        $note = StudentNote::query()->create([
            'student_id' => $student->id,
            'body' => $body,
            'type' => $payload['type'],
            'color' => $payload['color'] ?? null,
            'is_active' => $payload['is_active'] ?? true,
            'audience_roles' => $this->audience->normalizeRoles($payload['audience_roles'] ?? null),
            'audience_user_ids' => $this->audience->normalizeUserIds($payload['audience_user_ids'] ?? null),
            'created_by' => $actor->id,
        ]);

        $note->load('creator:id,name');

        $this->notifyAudienceRecipients($note, $actor->id);

        StructuredLog::domain('student note created', [
            'noteId' => $note->id,
            'studentId' => $student->id,
            'userId' => $actor->id,
            'type' => $note->type,
        ]);

        return (new StudentNoteResource($note))->resolve();
    }

    /**
     * @param  array{
     *     body?: string,
     *     type?: string,
     *     color?: string|null,
     *     is_active?: bool,
     *     audience_roles?: list<string>|null,
     *     audience_user_ids?: list<int>|null,
     * }  $payload
     */
    public function update(StudentNote $note, array $payload, User $actor): array
    {
        $this->assertCanEditNote($actor, $note);

        $attributes = [];

        if (array_key_exists('body', $payload)) {
            $attributes['body'] = $this->normalizedBody((string) $payload['body']);
        }

        if (array_key_exists('type', $payload)) {
            $attributes['type'] = $payload['type'];
        }

        if (array_key_exists('color', $payload)) {
            $attributes['color'] = $payload['color'];
        }

        if (array_key_exists('is_active', $payload)) {
            $attributes['is_active'] = (bool) $payload['is_active'];
        }

        if (array_key_exists('audience_roles', $payload)) {
            $attributes['audience_roles'] = $this->audience->normalizeRoles($payload['audience_roles']);
        }

        if (array_key_exists('audience_user_ids', $payload)) {
            $attributes['audience_user_ids'] = $this->audience->normalizeUserIds($payload['audience_user_ids']);
        }

        if ($attributes !== []) {
            $note->update($attributes);
        }

        $note->load('creator:id,name');

        $this->notifyAudienceRecipients($note, $actor->id);

        StructuredLog::domain('student note updated', [
            'noteId' => $note->id,
            'studentId' => $note->student_id,
            'userId' => $actor->id,
        ]);

        return (new StudentNoteResource($note))->resolve();
    }

    public function delete(StudentNote $note, User $actor): void
    {
        $this->assertCanEditNote($actor, $note);

        $noteId = $note->id;
        $studentId = $note->student_id;
        $note->delete();

        StructuredLog::domain('student note deleted', [
            'noteId' => $noteId,
            'studentId' => $studentId,
            'userId' => $actor->id,
        ]);
    }

    /**
     * @return list<array{id: int, name: string, email: string|null, roles: list<string>}>
     */
    public function searchRecipients(User $viewer, string $query, ?array $roles = null): array
    {
        if (! $viewer->hasAnyRole(['admin', 'teacher', 'manager'])) {
            abort(403, 'Доступ заборонено');
        }

        $roleFilter = $this->audience->normalizeRoles($roles ?? StudentNoteAudience::ROLES);

        if ($roleFilter === []) {
            $roleFilter = StudentNoteAudience::ROLES;
        }

        $usersQuery = User::query()
            ->with('roles:id,name')
            ->whereHas('roles', fn ($builder) => $builder->whereIn('name', $roleFilter))
            ->orderBy('name');

        $normalizedQuery = trim($query);

        if ($normalizedQuery !== '') {
            $usersQuery->where(function ($builder) use ($normalizedQuery): void {
                $builder
                    ->where('name', 'like', '%'.$normalizedQuery.'%')
                    ->orWhere('email', 'like', '%'.$normalizedQuery.'%')
                    ->orWhere('phone', 'like', '%'.$normalizedQuery.'%');
            });
        }

        return $usersQuery
            ->limit(20)
            ->get(['id', 'name', 'email'])
            ->map(static fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'roles' => $user->roles->pluck('name')->values()->all(),
            ])
            ->values()
            ->all();
    }

    private function normalizedBody(string $body): string
    {
        $normalized = trim($body);

        if ($normalized === '') {
            throw ValidationException::withMessages([
                'body' => ['Текст нотатки є обовʼязковим.'],
            ]);
        }

        return $normalized;
    }

    private function assertCanView(User $viewer, User $student): void
    {
        if (! $this->studentAccessService->canUserManageStudent($viewer, $student)) {
            abort(403, 'Доступ заборонено');
        }
    }

    private function assertCanManage(User $viewer, User $student): void
    {
        if (! $viewer->hasAnyRole(['admin', 'teacher', 'manager'])) {
            abort(403, 'Доступ заборонено');
        }

        $this->assertCanView($viewer, $student);
    }

    private function assertCanEditNote(User $viewer, StudentNote $note): void
    {
        $student = $note->relationLoaded('student')
            ? $note->student
            : $note->student()->firstOrFail();

        $this->assertCanView($viewer, $student);

        if ($viewer->hasRole('admin')) {
            return;
        }

        if ($viewer->hasAnyRole(['teacher', 'manager']) && $note->created_by === $viewer->id) {
            return;
        }

        abort(403, 'Доступ заборонено');
    }

    private function notifyAudienceRecipients(StudentNote $note, ?int $actorId = null): void
    {
        $student = $note->relationLoaded('student')
            ? $note->student
            : $note->student()->firstOrFail();

        $recipientIds = $this->notifications->resolveRecipientIds($note, $student);

        if ($recipientIds === []) {
            return;
        }

        $existingRecipientIds = $note->notifications()
            ->pluck('user_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $newRecipientIds = array_values(array_diff($recipientIds, $existingRecipientIds));

        if ($newRecipientIds === []) {
            return;
        }

        $this->notifications->notifyRecipients($note, $newRecipientIds, $actorId);
    }
}
