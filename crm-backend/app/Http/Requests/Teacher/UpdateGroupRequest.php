<?php

namespace App\Http\Requests\Teacher;

use Illuminate\Foundation\Http\FormRequest;

class UpdateGroupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasRole('teacher') ?? false;
    }

    public function rules(): array
    {
        return [
            'status' => ['sometimes', 'string', 'in:pending,active,finished'],
            'default_lesson_url' => ['sometimes', 'nullable', 'string', 'max:512', 'url', 'regex:/^https?:\/\//i'],
        ];
    }
}
