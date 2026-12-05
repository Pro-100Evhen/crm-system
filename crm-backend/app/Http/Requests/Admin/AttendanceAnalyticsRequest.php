<?php

namespace App\Http\Requests\Admin;

use App\Services\AttendanceAnalyticsService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AttendanceAnalyticsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasRole('admin') ?? false;
    }

    public function rules(): array
    {
        return [
            'period' => ['required', 'string', Rule::in([
                AttendanceAnalyticsService::PERIOD_MONTH,
                AttendanceAnalyticsService::PERIOD_QUARTER,
                AttendanceAnalyticsService::PERIOD_YEAR,
                AttendanceAnalyticsService::PERIOD_CUSTOM,
            ])],
            'from' => [
                Rule::requiredIf(fn () => $this->input('period') === AttendanceAnalyticsService::PERIOD_CUSTOM),
                'nullable',
                'date',
            ],
            'to' => [
                Rule::requiredIf(fn () => $this->input('period') === AttendanceAnalyticsService::PERIOD_CUSTOM),
                'nullable',
                'date',
                'after_or_equal:from',
            ],
            'anchor' => ['nullable', 'date'],
            'group_id' => ['nullable', 'integer', 'exists:groups,id'],
            'teacher_id' => ['nullable', 'integer', 'exists:users,id'],
            'course_id' => ['nullable', 'integer', 'exists:courses,id'],
        ];
    }

    public function messages(): array
    {
        return [
            'period.required' => 'Оберіть період.',
            'period.in' => 'Некоректний період.',
            'from.required' => 'Вкажіть дату початку періоду.',
            'to.required' => 'Вкажіть дату кінця періоду.',
            'to.after_or_equal' => 'Дата кінця має бути не раніше дати початку.',
        ];
    }
}
