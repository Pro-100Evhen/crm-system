<?php

namespace App\Http\Requests\Chat;

use App\Models\Message;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'message' => ['required', 'string', 'max:'.Message::MAX_BODY_LENGTH],
            'type' => ['sometimes', 'string', Rule::in([Message::TYPE_TEXT, Message::TYPE_FILE])],
            'parent_id' => ['sometimes', 'nullable', 'integer', 'exists:messages,id'],
            'forwarded_from_user_id' => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
        ];
    }
}
