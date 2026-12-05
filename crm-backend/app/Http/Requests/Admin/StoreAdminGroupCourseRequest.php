<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreAdminGroupCourseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasRole('admin') ?? false;
    }

    public function rules(): array
    {
        return [
            'group_id' => ['required', 'integer', 'exists:groups,id'],
            'course_id' => ['required', 'integer', 'exists:courses,id'],
            'starts_on' => ['nullable', 'date'],
            'ends_on' => ['nullable', 'date', 'after_or_equal:starts_on'],
        ];
    }

    public function messages(): array
    {
        return [
            'group_id.required' => 'Оберіть групу.',
            'course_id.required' => 'Оберіть курс.',
            'ends_on.after_or_equal' => 'Дата закінчення має бути не раніше за дату початку.',
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $exists = \App\Models\GroupCourse::query()
                ->where('group_id', $this->integer('group_id'))
                ->where('course_id', $this->integer('course_id'))
                ->exists();

            if ($exists) {
                $validator->errors()->add(
                    'group_id',
                    'Цей курс уже привʼязаний до обраної групи.',
                );
            }
        });
    }
}
