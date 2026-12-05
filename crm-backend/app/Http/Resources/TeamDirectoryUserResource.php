<?php

namespace App\Http\Resources;

use App\Support\UserOnlinePresence;
use App\Support\UserPresence;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TeamDirectoryUserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'status' => $this->status,
            'avatar_url' => $this->avatar_url,
            'phone' => $this->phone,
            'roles' => $this->relationLoaded('roles')
                ? $this->roles->pluck('name')->values()->all()
                : [],
            'specialization' => $this->specialization,
            'weekly_load' => (int) ($this->weekly_load ?? 0),
            'active_groups_count' => (int) ($this->active_groups_count ?? 0),
            'is_online' => UserOnlinePresence::isOnline($this->last_seen_at),
            'last_seen_at' => $this->last_seen_at?->toIso8601String(),
            'profile_updated_at' => $this->updated_at?->toIso8601String(),
            ...UserPresence::payloadFor($this->resource, $request->user()),
        ];
    }
}
