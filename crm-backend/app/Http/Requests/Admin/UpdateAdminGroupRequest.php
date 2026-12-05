<?php

namespace App\Http\Requests\Admin;

use App\Models\Group;
use App\Models\User;
use App\Rules\ExistsStudent;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateAdminGroupRequest extends FormRequest
{
    public function authorize(): bool
    {
        if (! ($this->user()?->hasRole('admin') ?? false)) {
            return false;
        }

        $group = $this->route('group');

        return $group instanceof Group ? ! $group->isArchived() : true;
    }

    public function rules(): array
    {
        /** @var Group|null $group */
        $group = $this->route('group');
        $groupId = $group?->id;

        return [
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('groups', 'name')->ignore($groupId),
            ],
            'teacher_id' => ['sometimes', 'required', 'integer', 'exists:users,id'],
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
            if (! $this->has('teacher_id')) {
                return;
            }

            $teacherId = $this->input('teacher_id');
            $user = User::query()->find($teacherId);
            if (! $user?->hasRole('teacher')) {
                $validator->errors()->add('teacher_id', 'Обраний користувач не є викладачем.');
            }
        });
    }

    protected function failedAuthorization(): void
    {
        abort(403, 'Архівні групи не можна редагувати.');
    }
}
