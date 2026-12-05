<?php

namespace App\Http\Requests\Student;

use App\Models\StudentNote;
use App\Support\StudentNoteAudience;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStudentNoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasAnyRole(['admin', 'teacher', 'manager']) ?? false;
    }

    public function rules(): array
    {
        return [
            'body' => ['sometimes', 'required', 'string', 'max:5000', 'regex:/\S/'],
            'type' => ['sometimes', 'required', 'string', Rule::in(StudentNote::TYPES)],
            'color' => ['sometimes', 'nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'is_active' => ['sometimes', 'boolean'],
            'audience_roles' => ['sometimes', 'nullable', 'array'],
            'audience_roles.*' => ['string', Rule::in(StudentNoteAudience::ROLES)],
            'audience_user_ids' => ['sometimes', 'nullable', 'array'],
            'audience_user_ids.*' => ['integer', 'exists:users,id'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('body')) {
            $this->merge([
                'body' => trim((string) $this->input('body')),
            ]);
        }
    }

    public function messages(): array
    {
        return [
            'body.required' => 'Текст нотатки є обовʼязковим.',
            'type.in' => 'Невідомий тип нотатки.',
        ];
    }
}
