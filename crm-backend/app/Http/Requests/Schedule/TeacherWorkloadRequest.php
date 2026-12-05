<?php

namespace App\Http\Requests\Schedule;

use App\Services\TeacherWorkloadAnalyticsService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TeacherWorkloadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasRole('admin') ?? false;
    }

    public function rules(): array
    {
        return [
            'period' => ['required', 'string', Rule::in([
                TeacherWorkloadAnalyticsService::PERIOD_WEEK,
                TeacherWorkloadAnalyticsService::PERIOD_MONTH,
            ])],
            'from' => ['nullable', 'date'],
            'teacher_id' => ['nullable', 'integer', 'exists:users,id'],
        ];
    }

    public function messages(): array
    {
        return [
            'period.required' => 'Оберіть період (тиждень або місяць).',
            'period.in' => 'Некоректний період.',
            'teacher_id.exists' => 'Викладач не знайдений.',
        ];
    }
}
