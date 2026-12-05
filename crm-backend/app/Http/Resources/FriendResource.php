<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FriendResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'friendship_id' => $this->when(isset($this->friendship_id), $this->friendship_id),
            'friendship_status' => $this->when(isset($this->friendship_status), $this->friendship_status),
        ];
    }
}
