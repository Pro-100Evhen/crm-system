<?php

namespace App\Http\Requests\Chat;

use App\Models\MessageReaction;
use Illuminate\Foundation\Http\FormRequest;

class ToggleReactionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'reaction' => ['required', 'string', 'max:'.MessageReaction::MAX_REACTION_LENGTH],
        ];
    }
}
