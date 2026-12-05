<?php

namespace App\Http\Requests\Schedule;

use App\Models\Lesson;
use Illuminate\Foundation\Http\FormRequest;

class StoreLessonRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Lesson::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'group_course_id' => ['required_without_all:group_id,course_id', 'integer', 'exists:group_courses,id'],
            'group_id' => ['required_without:group_course_id', 'integer', 'exists:groups,id'],
            'course_id' => ['required_without:group_course_id', 'integer', 'exists:courses,id'],
            'teacher_id' => ['nullable', 'integer', 'exists:users,id'],
            'start_time' => ['required', 'date'],
            'end_time' => ['required', 'date', 'after:start_time'],
            'cancelled' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'group_course_id.required_without_all' => 'Оберіть курс у групі.',
            'group_course_id.exists' => 'Курс у групі не знайдений.',
            'group_id.required_without' => 'Оберіть групу або курс у групі.',
            'group_id.exists' => 'Група не знайдена.',
            'course_id.required_without' => 'Оберіть курс або курс у групі.',
            'course_id.exists' => 'Курс не знайдений.',
            'teacher_id.exists' => 'Викладач не знайдений.',
            'start_time.required' => 'Вкажіть час початку.',
            'end_time.required' => 'Вкажіть час закінчення.',
            'end_time.after' => 'Час закінчення має бути пізніше за час початку.',
        ];
    }
}
