<?php

namespace App\Http\Requests\Chat;

use App\Models\Message;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DeleteMessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'type' => [
                'required',
                'string',
                Rule::in([Message::DELETE_FOR_EVERYONE, Message::DELETE_FOR_ME]),
            ],
        ];
    }
}
