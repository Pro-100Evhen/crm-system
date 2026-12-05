<?php

namespace App\Http\Requests\Assistant;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AssistantChatRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'message' => ['required', 'string', 'max:2000'],
            'history' => ['sometimes', 'array', 'max:20'],
            'history.*.role' => ['required', 'string', Rule::in(['user', 'assistant'])],
            'history.*.content' => ['required', 'string', 'max:4000'],
            'context' => ['sometimes', 'array'],
            'context.pathname' => ['sometimes', 'nullable', 'string', 'max:255'],
            'context.roles' => ['sometimes', 'array', 'max:10'],
            'context.roles.*' => ['string', 'max:50'],
            'context.locale' => ['sometimes', 'nullable', 'string', 'max:10'],
        ];
    }
}
