<?php

namespace App\Http\Requests\Student;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStudentLifecycleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'group_id' => ['sometimes', 'required', 'integer', 'exists:groups,id'],
            'status' => ['sometimes', 'string', Rule::in(['active', 'trial', 'inactive'])],
            'phone' => ['sometimes', 'nullable', 'string', 'max:20'],
            'email' => ['sometimes', 'nullable', 'email', Rule::unique('users', 'email')->ignore($this->route('id'))],
            'additional_info' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'social_media' => ['sometimes', 'nullable', 'array'],
            'social_media.instagram' => ['sometimes', 'nullable', 'url', 'max:255'],
            'social_media.telegram' => ['sometimes', 'nullable', 'string', 'max:255'],
            'tuition_fee' => ['sometimes', 'nullable', 'numeric', 'min:0'],
        ];
    }
}
