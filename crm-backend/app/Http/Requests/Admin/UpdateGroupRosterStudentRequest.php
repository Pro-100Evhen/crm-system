<?php

namespace App\Http\Requests\Admin;

use App\Support\RoleAccess;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateGroupRosterStudentRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null && RoleAccess::canManageGroupRoster($user);
    }

    public function rules(): array
    {
        $studentId = $this->route('student')?->id ?? $this->route('student');

        return [
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'nullable', 'email', Rule::unique('users', 'email')->ignore($studentId)],
            'phone' => ['sometimes', 'nullable', 'string', 'max:20'],
            'status' => ['sometimes', 'string', Rule::in(['active', 'trial', 'inactive'])],
            'additional_info' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'social_media' => ['sometimes', 'nullable', 'array'],
            'social_media.instagram' => ['sometimes', 'nullable', 'url', 'max:255'],
            'social_media.telegram' => ['sometimes', 'nullable', 'string', 'max:255'],
            'tuition_fee' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'monthly_fee' => ['sometimes', 'nullable', 'numeric', 'min:0'],
        ];
    }
}
