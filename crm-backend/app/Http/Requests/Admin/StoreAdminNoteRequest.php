<?php

namespace App\Http\Requests\Admin;

use App\Models\AdminNote;
use App\Support\RoleAccess;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAdminNoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null && RoleAccess::canAccessAdminNotes($this->user());
    }

    public function rules(): array
    {
        return [
            'title' => ['nullable', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:10000'],
            'type' => ['required', 'string', Rule::in(AdminNote::TYPES)],
            'color' => ['nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'is_pinned' => ['sometimes', 'boolean'],
            'audience_roles' => ['sometimes', 'array'],
            'audience_roles.*' => ['string', Rule::in(['admin', 'teacher', 'manager'])],
            'audience_user_ids' => ['sometimes', 'array'],
            'audience_user_ids.*' => ['integer', 'distinct', 'exists:users,id'],
            'tagged_admin_ids' => ['sometimes', 'array'],
            'tagged_admin_ids.*' => ['integer', 'distinct', 'exists:users,id'],
        ];
    }

    public function messages(): array
    {
        return [
            'body.required' => 'Текст нотатки є обовʼязковим.',
            'type.required' => 'Тип нотатки є обовʼязковим.',
            'type.in' => 'Невідомий тип нотатки.',
        ];
    }
}
