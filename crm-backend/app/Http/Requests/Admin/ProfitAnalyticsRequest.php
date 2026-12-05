<?php

namespace App\Http\Requests\Admin;

use App\Services\ProfitAnalyticsService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProfitAnalyticsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasRole('admin') ?? false;
    }

    public function rules(): array
    {
        return [
            'period' => ['required', 'string', Rule::in([
                ProfitAnalyticsService::PERIOD_MONTH,
                ProfitAnalyticsService::PERIOD_QUARTER,
                ProfitAnalyticsService::PERIOD_YEAR,
                ProfitAnalyticsService::PERIOD_CUSTOM,
            ])],
            'from' => [
                Rule::requiredIf(fn () => $this->input('period') === ProfitAnalyticsService::PERIOD_CUSTOM),
                'nullable',
                'date',
            ],
            'to' => [
                Rule::requiredIf(fn () => $this->input('period') === ProfitAnalyticsService::PERIOD_CUSTOM),
                'nullable',
                'date',
                'after_or_equal:from',
            ],
            'anchor' => ['nullable', 'date'],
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
