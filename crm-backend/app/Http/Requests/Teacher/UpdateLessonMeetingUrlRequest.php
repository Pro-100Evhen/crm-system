<?php

namespace App\Http\Requests\Teacher;

use App\Models\Lesson;
use Illuminate\Foundation\Http\FormRequest;

class UpdateLessonMeetingUrlRequest extends FormRequest
{
    public function authorize(): bool
    {
        $lesson = $this->route('lesson');

        return $lesson instanceof Lesson && $this->user()?->can('updateMeetingUrl', $lesson);
    }

    public function rules(): array
    {
        return [
            'meeting_url' => ['nullable', 'string', 'max:512', 'url', 'regex:/^https?:\/\//i'],
        ];
    }
}
