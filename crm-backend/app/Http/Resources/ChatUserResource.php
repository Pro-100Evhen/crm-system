<?php

namespace App\Http\Resources;

use App\Support\UserPresence;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ChatUserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'avatar_url' => UserPresence::viewerCanSee($request->user()) ? $this->avatar_url : null,
            'muted_until' => filled($this->pivot?->muted_until ?? null)
                ? \Illuminate\Support\Carbon::parse($this->pivot->muted_until)->toIso8601String()
                : null,
            'role' => $this->pivot?->role ?? (((bool) ($this->pivot?->is_owner ?? false)) ? 'owner' : 'member'),
            'is_chat_admin' => in_array($this->pivot?->role ?? '', ['owner', 'admin'], true)
                || (bool) ($this->pivot?->is_owner ?? false),
            ...UserPresence::payloadFor($this->resource, $request->user()),
        ];
    }
}
