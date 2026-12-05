<?php

namespace App\Services;

use App\Models\User;
use App\Support\ManagerNameAbbreviation;
use App\Support\StudentAdminDisplayName;
use Illuminate\Validation\ValidationException;

class RegistrationRequestService
{
    public function __construct(
        private readonly RegistrationNotificationService $notifications,
        private readonly AdminApplicationNotificationService $applicationNotifications,
    ) {}

    /**
     * @return list<array{
     *     id: int,
     *     name: string,
     *     email: string,
     *     phone: string|null,
     *     status: string,
     *     role: string,
     *     registration_comment: string|null,
     *     created_at: string|null,
     *     updated_at: string|null
     * }>
     */
    public function listPending(): array
    {
        return User::query()
            ->role(['teacher', 'student'])
            ->where('status', User::STATUS_PENDING)
            ->with(['roles:id,name', 'referralManager:id,name'])
            ->orderBy('created_at')
            ->get([
                'id',
                'name',
                'email',
                'phone',
                'status',
                'registration_comment',
                'referral_manager_id',
                'parent_contacts',
                'created_at',
                'updated_at',
            ])
            ->map(fn (User $user) => $this->formatPendingRequest($user))
            ->values()
            ->all();
    }

    public function approve(User $user): User
    {
        $this->ensurePendingRegistration($user);

        $user->update([
            'status' => User::STATUS_ACTIVE,
        ]);

        $approved = $user->fresh(['roles']);
        $this->notifications->notifyRegistrationApproved($approved);
        $this->applicationNotifications->dismissRegistrationRequest($user);

        return $approved;
    }

    public function reject(User $user): User
    {
        $this->ensurePendingRegistration($user);

        $user->update([
            'status' => User::STATUS_REJECTED,
        ]);

        $this->applicationNotifications->dismissRegistrationRequest($user);

        return $user->fresh(['roles']);
    }

    /**
     * @return array{
     *     id: int,
     *     name: string,
     *     email: string,
     *     phone: string|null,
     *     status: string,
     *     role: string,
     *     registration_comment: string|null,
     *     created_at: string|null,
     *     updated_at: string|null
     * }
     */
    private function formatPendingRequest(User $user): array
    {
        $role = $user->roles->first()?->name ?? 'unknown';

        return [
            'id' => $user->id,
            'name' => $user->name,
            'admin_display_name' => StudentAdminDisplayName::format($user),
            'email' => $user->email,
            'phone' => $user->phone,
            'status' => $user->status,
            'role' => $role,
            'registration_comment' => $user->registration_comment,
            'referral_manager' => $user->referralManager ? [
                'id' => $user->referralManager->id,
                'name' => $user->referralManager->name,
                'abbreviation' => ManagerNameAbbreviation::fromName($user->referralManager->name),
            ] : null,
            'parent_contacts' => is_array($user->parent_contacts) ? $user->parent_contacts : [],
            'created_at' => $user->created_at?->toIso8601String(),
            'updated_at' => $user->updated_at?->toIso8601String(),
        ];
    }

    private function ensurePendingRegistration(User $user): void
    {
        $isAllowedRole = $user->hasAnyRole(['teacher', 'student']);

        if (! $isAllowedRole || $user->status !== User::STATUS_PENDING) {
            throw ValidationException::withMessages([
                'user' => ['Заявку не знайдено або вона вже опрацьована.'],
            ]);
        }
    }
}
