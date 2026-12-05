<?php

namespace App\Services;

use App\Models\User;
use App\Support\ParentContactRelationship;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class RegistrationService
{
    public function __construct(
        private readonly RegistrationNotificationService $notifications,
    ) {}

    /**
     * @param  array{
     *     last_name: string,
     *     first_name: string,
     *     patronymic: string,
     *     phone: string,
     *     email: string,
     *     password: string,
     *     referral_manager_id?: int|null,
     *     parent_contacts: list<array{full_name: string, phone: string, relationship: string, relationship_other?: string|null}>,
     *     is_password_reset_required?: bool,
     * }  $data
     * @return array{user: User, requires_approval: bool}
     */
    public function register(array $data): array
    {
        $email = strtolower($data['email']);
        $existing = User::withTrashed()->where('email', $email)->first();

        if ($existing) {
            throw ValidationException::withMessages([
                'email' => [__('validation.unique', ['attribute' => 'email'])],
            ]);
        }

        $user = User::create([
            'name' => $this->composeFullName($data),
            'email' => $email,
            'phone' => trim($data['phone']),
            'password' => Hash::make($data['password']),
            'registration_comment' => null,
            'referral_manager_id' => $this->resolveReferralManagerId($data),
            'parent_contacts' => $this->normalizeParentContacts($data['parent_contacts']),
            'is_password_reset_required' => true,
            'status' => User::STATUS_PENDING,
        ]);
        $user->assignRole('student');

        $this->notifications->notifyAdminsAboutNewStudentRequest($user);

        return [
            'user' => $user,
            'requires_approval' => true,
        ];
    }

    /**
     * @param  array{last_name: string, first_name: string, patronymic: string}  $data
     */
    private function composeFullName(array $data): string
    {
        return trim(implode(' ', [
            trim($data['last_name']),
            trim($data['first_name']),
            trim($data['patronymic']),
        ]));
    }

    /**
     * @param  list<array{full_name?: string, phone?: string, relationship?: string, relationship_other?: string|null}>  $contacts
     * @return list<array{full_name: string, phone: string, relationship: string}>
     */
    private function normalizeParentContacts(array $contacts): array
    {
        return collect($contacts)
            ->map(function (array $contact): array {
                $relationshipKey = (string) ($contact['relationship'] ?? '');

                return [
                    'full_name' => trim((string) ($contact['full_name'] ?? '')),
                    'phone' => trim((string) ($contact['phone'] ?? '')),
                    'relationship' => ParentContactRelationship::label(
                        $relationshipKey,
                        isset($contact['relationship_other']) ? (string) $contact['relationship_other'] : null,
                    ),
                ];
            })
            ->filter(fn (array $contact) => $contact['full_name'] !== ''
                && $contact['phone'] !== ''
                && $contact['relationship'] !== '')
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function resolveReferralManagerId(array $data): ?int
    {
        $managerId = isset($data['referral_manager_id']) ? (int) $data['referral_manager_id'] : null;

        if ($managerId === null || $managerId <= 0) {
            return null;
        }

        $manager = User::query()
            ->role('manager')
            ->where('id', $managerId)
            ->where('status', User::STATUS_ACTIVE)
            ->first();

        if ($manager === null) {
            throw ValidationException::withMessages([
                'referral_manager_id' => ['Обраного менеджера не знайдено.'],
            ]);
        }

        return $manager->id;
    }
}
