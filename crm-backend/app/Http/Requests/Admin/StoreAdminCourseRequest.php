<?php

namespace App\Http\Requests\Admin;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreAdminCourseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasRole('admin') ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:255'],
            'level' => ['required', 'string', 'max:64'],
            'code' => ['nullable', 'string', 'max:64', Rule::unique('courses', 'code')],
            'description' => ['nullable', 'string', 'max:5000'],
            'color' => ['nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'teacher_id' => ['nullable', 'integer', 'exists:users,id'],
            'group_ids' => ['sometimes', 'array'],
            'group_ids.*' => ['integer', 'distinct', 'exists:groups,id'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Назва курсу є обовʼязковою.',
            'category.required' => 'Категорія курсу є обовʼязковою.',
            'level.required' => 'Рівень курсу є обовʼязковим.',
            'code.unique' => 'Курс з таким кодом вже існує.',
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
