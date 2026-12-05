<?php

namespace App\Http\Requests\Admin;

use App\Models\Group;
use App\Models\User;
use App\Rules\ExistsStudent;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreAdminGroupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasRole('admin') ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255', Rule::unique('groups', 'name')],
            'teacher_id' => ['required', 'integer', 'exists:users,id'],
            'max_students' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'status' => ['sometimes', 'string', Rule::in([Group::STATUS_PENDING, Group::STATUS_ACTIVE])],
            'student_ids' => ['sometimes', 'array'],
            'student_ids.*' => ['integer', 'distinct', new ExistsStudent],
        ];
    }

    public function messages(): array
    {
        return [
            'name.unique' => 'Група з такою назвою вже існує.',
            'teacher_id.required' => 'Оберіть викладача для групи.',
            'teacher_id.exists' => 'Обраний користувач не знайдений.',
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $teacherId = $this->input('teacher_id');
            if ($teacherId === null) {
                return;
            }

            $user = User::query()->find($teacherId);
            if (! $user?->hasRole('teacher')) {
                $validator->errors()->add('teacher_id', 'Обраний користувач не є викладачем.');
            }
        });
    }
}
