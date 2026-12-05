<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ChatResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'is_group' => $this->is_group,
            'kind' => $this->kind ?? ($this->is_group ? 'group' : 'direct'),
            'group_id' => $this->group_id,
            'parent_chat_id' => $this->parent_chat_id,
            'topic_slug' => $this->topic_slug,
            'topic_type' => $this->topic_type,
            'student_id' => $this->student_id,
            'is_system' => (bool) ($this->is_system ?? false),
            'sort_order' => $this->sort_order,
            'created_by' => $this->created_by,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'unread_count' => $this->when(
                isset($this->unread_count),
                (int) $this->unread_count
            ),
            'is_frozen' => $this->when(
                isset($this->is_frozen),
                (bool) $this->is_frozen
            ),
            'is_owner' => $this->when(
                $this->pivot !== null,
                fn () => (bool) ($this->pivot->is_owner ?? false)
                    || ($this->pivot->role ?? null) === 'owner'
            ),
            'member_role' => $this->when(
                $this->pivot !== null,
                fn () => $this->pivot->role ?? ((bool) ($this->pivot->is_owner ?? false) ? 'owner' : 'member')
            ),
            'is_silent_observer' => $this->when(
                $this->pivot !== null,
                fn () => (bool) ($this->pivot->is_silent ?? false)
            ),
            'muted_until' => $this->when(
                $this->pivot !== null,
                fn () => filled($this->pivot->muted_until ?? null)
                    ? \Illuminate\Support\Carbon::parse($this->pivot->muted_until)->toIso8601String()
                    : null
            ),
            'left_at' => $this->when(
                $this->pivot !== null,
                fn () => filled($this->pivot->left_at ?? null)
                    ? \Illuminate\Support\Carbon::parse($this->pivot->left_at)->toIso8601String()
                    : null
            ),
            'latest_message' => $this->whenLoaded(
                'latestMessage',
                fn () => $this->latestMessage
                    ? new MessageResource($this->latestMessage)
                    : null
            ),
            'users' => $this->when(
                $this->relationLoaded('visibleUsers') || $this->relationLoaded('users'),
                fn () => ChatUserResource::collection(
                    $this->relationLoaded('visibleUsers') ? $this->visibleUsers : $this->users
                )
            ),
            'visible_users' => $this->whenLoaded(
                'visibleUsers',
                fn () => ChatUserResource::collection($this->visibleUsers)
            ),
            'topics' => $this->whenLoaded(
                'topics',
                fn () => ChatResource::collection($this->topics)
            ),
            'group' => $this->whenLoaded(
                'group',
                fn () => $this->group ? [
                    'id' => $this->group->id,
                    'name' => $this->group->name,
                    'default_lesson_url' => $this->group->default_lesson_url,
                ] : null
            ),
            'student' => $this->whenLoaded(
                'student',
                fn () => $this->student ? [
                    'id' => $this->student->id,
                    'name' => $this->student->name,
                ] : null
            ),
        ];
    }
}
