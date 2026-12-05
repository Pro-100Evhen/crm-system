<?php

namespace App\Http\Requests\Schedule;

use App\Services\TeacherWorkloadAnalyticsService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TeacherSalaryPreviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasRole('admin') ?? false;
    }

    public function rules(): array
    {
        return [
            'teacher_id' => ['required', 'integer', 'exists:users,id'],
            'period' => ['required', 'string', Rule::in([
                TeacherWorkloadAnalyticsService::PERIOD_WEEK,
                TeacherWorkloadAnalyticsService::PERIOD_MONTH,
            ])],
            'from' => ['nullable', 'date'],
            'rate' => ['required', 'numeric', 'gt:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'teacher_id.required' => 'Оберіть викладача.',
            'teacher_id.exists' => 'Викладач не знайдений.',
            'period.required' => 'Оберіть період.',
            'period.in' => 'Некоректний період.',
            'rate.required' => 'Вкажіть ставку за пару.',
            'rate.gt' => 'Ставка має бути більше 0.',
        ];
    }
}
