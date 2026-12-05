<?php

namespace App\Http\Requests\Schedule;

use App\Models\Lesson;
use Illuminate\Foundation\Http\FormRequest;

class UpdateLessonRequest extends FormRequest
{
    public function authorize(): bool
    {
        $lesson = $this->route('lesson');

        return $lesson instanceof Lesson && $this->user()?->can('update', $lesson);
    }

    public function rules(): array
    {
        return [
            'group_course_id' => ['sometimes', 'integer', 'exists:group_courses,id'],
            'group_id' => ['sometimes', 'integer', 'exists:groups,id'],
            'course_id' => ['sometimes', 'integer', 'exists:courses,id'],
            'teacher_id' => ['nullable', 'integer', 'exists:users,id'],
            'start_time' => ['sometimes', 'date'],
            'end_time' => ['sometimes', 'date', 'after:start_time'],
            'cancelled' => ['sometimes', 'boolean'],
        ];
    }
}
