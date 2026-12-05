<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\StudentNote */
class StudentNoteResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $audienceUsers = $this->resolveAudienceUsers();

        return [
            'id' => $this->id,
            'body' => $this->body,
            'type' => $this->type,
            'color' => $this->color,
            'is_active' => (bool) $this->is_active,
            'audience_roles' => $this->audience_roles ?? [],
            'audience_user_ids' => $this->audience_user_ids ?? [],
            'audience_users' => $audienceUsers,
            'created_by' => $this->whenLoaded('creator', fn () => [
                'id' => $this->creator?->id,
                'name' => $this->creator?->name,
            ]),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }

    /**
     * @return list<array{id: int, name: string, email: string|null}>
     */
    private function resolveAudienceUsers(): array
    {
        $ids = array_map('intval', $this->audience_user_ids ?? []);

        if ($ids === []) {
            return [];
        }

        return User::query()
            ->whereIn('id', $ids)
            ->orderBy('name')
            ->get(['id', 'name', 'email'])
            ->map(static fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ])
            ->values()
            ->all();
    }
}
