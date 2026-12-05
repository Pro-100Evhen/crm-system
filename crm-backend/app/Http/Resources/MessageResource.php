<?php

namespace App\Http\Resources;

use App\Services\Chat\ChatMessageMediaService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $mediaService = app(ChatMessageMediaService::class);

        return [
            'id' => $this->id,
            'chat_id' => $this->chat_id,
            'user_id' => $this->user_id,
            'parent_id' => $this->parent_id,
            'forwarded_from_user_id' => $this->forwarded_from_user_id,
            'message' => $this->message,
            'type' => $this->type,
            'file_url' => $mediaService->publicUrl($this->file_path),
            'file_name' => $this->file_name,
            'mime_type' => $this->mime_type,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'user' => $this->whenLoaded('user', fn () => new ChatUserResource($this->user)),
            'parent' => $this->whenLoaded('parent', fn () => $this->parent
                ? new MessageResource($this->parent)
                : null),
            'forwarded_from_user' => $this->whenLoaded(
                'forwardedFromUser',
                fn () => $this->forwardedFromUser
                    ? new ChatUserResource($this->forwardedFromUser)
                    : null
            ),
            'reactions' => $this->when(
                isset($this->reactions_summary),
                $this->reactions_summary ?? []
            ),
            'my_reactions' => $this->when(
                isset($this->my_reactions),
                $this->my_reactions ?? []
            ),
        ];
    }
}
