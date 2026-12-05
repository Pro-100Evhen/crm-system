<?php

namespace App\Http\Requests\Student;

use App\Support\RoleAccess;
use Illuminate\Foundation\Http\FormRequest;

class StoreStudentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return RoleAccess::canManageGroupRoster($this->user());
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'unique:users,email'],
            'password' => ['nullable', 'string', 'min:8'],
            'phone' => ['nullable', 'string', 'max:20'],
            'status' => ['required', 'string', 'in:active,trial,inactive'],
            'additional_info' => ['nullable', 'string'],
        ];
    }
}
