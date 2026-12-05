<?php

namespace App\Services;

use App\Models\AdminNote;
use App\Models\AdminNoteNotification;
use App\Models\User;
use App\Support\AdminNoteAudience;
use App\Support\StructuredLog;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdminNoteService
{
    public function __construct(
        private readonly AdminNoteNotificationService $notifications,
        private readonly AdminNoteAudience $audience,
    ) {}

    /**
     * @param  array{
     *     search?: string,
     *     type?: string,
     *     scope?: string,
     *     pinned_only?: bool
     * }  $filters
     */
    public function paginate(array $filters, User $viewer, int $perPage = 12): LengthAwarePaginator
    {
        $query = AdminNote::query()
            ->with([
                'creator:id,name',
                'taggedAdmins:id,name',
            ])
            ->orderByDesc('is_pinned')
            ->latest('updated_at');

        $scope = $filters['scope'] ?? 'all';
        if ($scope === 'mine') {
            $query->where('created_by', $viewer->id);
        } elseif ($scope === 'for_me') {
            $this->applyForMeScope($query, $viewer);
        } elseif (! $viewer->hasRole('admin')) {
            $this->applyVisibilityScope($query, $viewer);
        }

        $type = trim((string) ($filters['type'] ?? ''));
        if ($type !== '' && $type !== 'all' && in_array($type, AdminNote::TYPES, true)) {
            $query->where('type', $type);
        }

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $like = '%'.$search.'%';
            $query->where(function ($builder) use ($like) {
                $builder
                    ->where('title', 'like', $like)
                    ->orWhere('body', 'like', $like);
            });
        }

        if (! empty($filters['pinned_only'])) {
            $query->where('is_pinned', true);
        }

        return $query->paginate($perPage);
    }

    private function applyForMeScope($query, User $viewer): void
    {
        $query->where(function ($builder) use ($viewer) {
            $builder->where('created_by', $viewer->id)
                ->orWhereHas('taggedAdmins', fn ($tagged) => $tagged->where('users.id', $viewer->id))
                ->orWhereJsonContains('audience_user_ids', $viewer->id);

            foreach (AdminNoteAudience::ROLES as $role) {
                if ($viewer->hasRole($role)) {
                    $builder->orWhereJsonContains('audience_roles', $role);
                }
            }
        });
    }

    private function applyVisibilityScope($query, User $viewer): void
    {
        $query->where(function ($builder) use ($viewer) {
            $builder->where(function ($open) {
                $open->where(function ($roles) {
                    $roles->whereNull('audience_roles')
                        ->orWhere('audience_roles', '[]');
                })->where(function ($users) {
                    $users->whereNull('audience_user_ids')
                        ->orWhere('audience_user_ids', '[]');
                });
            })
                ->orWhere('created_by', $viewer->id)
                ->orWhereJsonContains('audience_user_ids', $viewer->id);

            foreach (AdminNoteAudience::ROLES as $role) {
                if ($viewer->hasRole($role)) {
                    $builder->orWhereJsonContains('audience_roles', $role);
                }
            }
        });
    }

    /**
     * @return Collection<int, AdminNote>
     */
    public function pinnedPreview(int $limit = 5): Collection
    {
        return AdminNote::query()
            ->with([
                'creator:id,name',
                'taggedAdmins:id,name',
            ])
            ->where('is_pinned', true)
            ->latest('updated_at')
            ->limit($limit)
            ->get();
    }

    public function totalCount(User $viewer): int
    {
        return $this->audience->visibleCount($viewer);
    }

    /**
     * @return list<array{id: int, name: string, email: string|null, roles: list<string>}>
     */
    public function searchRecipients(User $viewer, string $query, ?array $roles = null): array
    {
        if (! $viewer->hasAnyRole(['admin', 'manager'])) {
            abort(403, 'Доступ заборонено');
        }

        $roleFilter = $this->audience->normalizeRoles($roles ?? AdminNoteAudience::ROLES);

        if ($roleFilter === []) {
            $roleFilter = AdminNoteAudience::ROLES;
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

    /**
     * @param  array{
     *     title?: string|null,
     *     body: string,
     *     type: string,
     *     color?: string|null,
     *     is_pinned?: bool,
     *     audience_roles?: list<string>|null,
     *     audience_user_ids?: list<int>|null,
     *     tagged_admin_ids?: list<int>
     * }  $payload
     */
    public function create(array $payload, User $creator): AdminNote
    {
        $audienceRoles = $this->audience->normalizeRoles($payload['audience_roles'] ?? null);
        $audienceUserIds = $this->audience->normalizeUserIds($payload['audience_user_ids'] ?? null);

        if ($audienceUserIds === [] && ! empty($payload['tagged_admin_ids'])) {
            $audienceUserIds = $this->audience->normalizeUserIds($payload['tagged_admin_ids']);
        }

        $note = DB::transaction(function () use ($payload, $creator, $audienceRoles, $audienceUserIds) {
            $note = AdminNote::create([
                'title' => isset($payload['title']) ? trim((string) $payload['title']) : null,
                'body' => trim($payload['body']),
                'type' => $payload['type'],
                'color' => $payload['color'] ?? null,
                'is_pinned' => (bool) ($payload['is_pinned'] ?? false),
                'audience_roles' => $audienceRoles,
                'audience_user_ids' => $audienceUserIds,
                'created_by' => $creator->id,
            ]);

            if (! empty($payload['tagged_admin_ids'])) {
                $this->syncLegacyTaggedAdmins($note, $payload['tagged_admin_ids']);
            }

            $this->notifyAudienceRecipients($note, $creator->id);

            return $note->load(['creator:id,name', 'taggedAdmins:id,name']);
        });

        StructuredLog::domain('admin note created', [
            'noteId' => $note->id,
            'userId' => $creator->id,
            'type' => $note->type,
            'isPinned' => $note->is_pinned,
            'taggedCount' => $note->taggedAdmins->count(),
            'audienceRoles' => $note->audience_roles,
            'audienceUsersCount' => count($note->audience_user_ids ?? []),
        ]);

        return $note;
    }

    /**
     * @param  array{
     *     title?: string|null,
     *     body?: string,
     *     type?: string,
     *     color?: string|null,
     *     is_pinned?: bool,
     *     audience_roles?: list<string>|null,
     *     audience_user_ids?: list<int>|null,
     *     tagged_admin_ids?: list<int>
     * }  $payload
     */
    public function update(AdminNote $note, array $payload, User $actor): AdminNote
    {
        $updated = DB::transaction(function () use ($note, $payload, $actor) {
            $attributes = [];

            if (array_key_exists('title', $payload)) {
                $title = trim((string) ($payload['title'] ?? ''));
                $attributes['title'] = $title !== '' ? $title : null;
            }

            if (array_key_exists('body', $payload)) {
                $attributes['body'] = trim((string) $payload['body']);
            }

            if (array_key_exists('type', $payload)) {
                $attributes['type'] = $payload['type'];
            }

            if (array_key_exists('color', $payload)) {
                $attributes['color'] = $payload['color'];
            }

            if (array_key_exists('is_pinned', $payload)) {
                $attributes['is_pinned'] = (bool) $payload['is_pinned'];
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

            if (array_key_exists('tagged_admin_ids', $payload)) {
                $this->syncLegacyTaggedAdmins($note, $payload['tagged_admin_ids'] ?? []);
            }

            $note->refresh();
            $this->notifyAudienceRecipients($note, $actor->id);

            return $note->fresh(['creator:id,name', 'taggedAdmins:id,name']);
        });

        StructuredLog::domain('admin note updated', [
            'noteId' => $updated->id,
            'userId' => $actor->id,
            'type' => $updated->type,
            'isPinned' => $updated->is_pinned,
        ]);

        return $updated;
    }

    public function delete(AdminNote $note, ?User $actor = null): void
    {
        $noteId = $note->id;
        $note->delete();

        StructuredLog::domain('admin note deleted', [
            'noteId' => $noteId,
            'userId' => $actor?->id,
        ]);
    }

    /**
     * @param  list<int>  $adminIds
     */
    private function syncLegacyTaggedAdmins(AdminNote $note, array $adminIds): void
    {
        $ids = collect($adminIds)
            ->map(fn ($id) => (int) $id)
            ->filter(fn (int $id) => $id > 0)
            ->unique()
            ->values();

        if ($ids->isEmpty()) {
            $note->taggedAdmins()->sync([]);

            return;
        }

        $validIds = User::query()
            ->whereIn('id', $ids)
            ->whereHas('roles', fn ($query) => $query->where('name', 'admin'))
            ->pluck('id');

        if ($validIds->count() !== $ids->count()) {
            throw ValidationException::withMessages([
                'tagged_admin_ids' => 'Можна позначати лише адміністраторів системи.',
            ]);
        }

        $note->taggedAdmins()->sync($validIds->all());
    }

    private function notifyAudienceRecipients(AdminNote $note, ?int $actorId = null): void
    {
        $recipientIds = $this->resolveAudienceRecipientIds($note);

        if ($recipientIds === []) {
            return;
        }

        $existingRecipientIds = AdminNoteNotification::query()
            ->where('admin_note_id', $note->id)
            ->pluck('user_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $newRecipientIds = array_values(array_diff($recipientIds, $existingRecipientIds));

        if ($newRecipientIds === []) {
            return;
        }

        $validIds = User::query()
            ->whereIn('id', $newRecipientIds)
            ->whereHas('roles', fn ($query) => $query->whereIn('name', AdminNoteAudience::ROLES))
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->values()
            ->all();

        $this->notifications->notifyTaggedAdmins($note, $validIds, $actorId);
    }

    /**
     * @return list<int>
     */
    private function resolveAudienceRecipientIds(AdminNote $note): array
    {
        $ids = collect(array_map('intval', $note->audience_user_ids ?? []));

        $roles = $note->audience_roles ?? [];
        if ($roles !== []) {
            $roleUserIds = User::query()
                ->whereHas('roles', fn ($query) => $query->whereIn('name', $roles))
                ->pluck('id');
            $ids = $ids->merge($roleUserIds);
        } elseif ($ids->isEmpty()) {
            $ids = User::query()
                ->whereHas('roles', fn ($query) => $query->whereIn('name', AdminNoteAudience::ROLES))
                ->pluck('id');
        }

        return $ids
            ->map(fn ($id) => (int) $id)
            ->filter(fn (int $id) => $id > 0)
            ->unique()
            ->values()
            ->all();
    }
}
