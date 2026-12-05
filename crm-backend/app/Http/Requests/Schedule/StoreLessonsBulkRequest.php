<?php

namespace App\Http\Requests\Schedule;

use App\Models\Lesson;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreLessonsBulkRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('createBulk', Lesson::class) ?? false;
    }

    public function rules(): array
    {
        $usesWeekdays = $this->usesWeekdaysMode();

        $rules = [
            'group_course_id' => ['required_without_all:group_id,course_id', 'integer', 'exists:group_courses,id'],
            'group_id' => ['required_without:group_course_id', 'integer', 'exists:groups,id'],
            'course_id' => ['required_without:group_course_id', 'integer', 'exists:courses,id'],
            'teacher_id' => ['nullable', 'integer', 'exists:users,id'],
            'start_time' => ['required', 'date'],
            'end_time' => ['required', 'date', 'after:start_time'],
            'cancelled' => ['sometimes', 'boolean'],
            'repeat' => ['required', 'array'],
        ];

        if ($usesWeekdays) {
            $rules['repeat.by_weekdays'] = ['required', 'array', 'min:1'];
            $rules['repeat.by_weekdays.*'] = ['integer', 'between:1,7', 'distinct'];
            $rules['repeat.period'] = ['sometimes', 'string', Rule::in(['month'])];
            $rules['repeat.end_date'] = ['required_without:repeat.period', 'nullable', 'date'];
            $rules['repeat.count'] = ['sometimes', 'integer', 'min:1', 'max:52'];
        } else {
            $rules['repeat.frequency'] = ['required', 'string', Rule::in(['daily', 'weekly'])];
            $rules['repeat.count'] = ['required', 'integer', 'min:1', 'max:52'];
            $rules['repeat.interval'] = ['sometimes', 'integer', 'min:1', 'max:12'];
            $rules['repeat.by_weekdays'] = ['prohibited'];
            $rules['repeat.end_date'] = ['prohibited'];
        }

        return $rules;
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v): void {
            if ($v->errors()->isNotEmpty()) {
                return;
            }

            if (! $this->usesWeekdaysMode()) {
                return;
            }

            $repeat = $this->input('repeat', []);
            if (($repeat['period'] ?? null) === 'month') {
                return;
            }

            if (empty($repeat['end_date'])) {
                $v->errors()->add(
                    'repeat.end_date',
                    'Вкажіть дату закінчення або оберіть період «1 місяць».',
                );

                return;
            }

            $start = Carbon::parse($this->input('start_time'));
            $endDate = Carbon::parse($repeat['end_date'])->startOfDay();

            if ($endDate->lt($start->copy()->startOfDay())) {
                $v->errors()->add(
                    'repeat.end_date',
                    'Дата закінчення періоду має бути не раніше за дату початку першого заняття.',
                );
            }
        });
    }

    public function messages(): array
    {
        return [
            'repeat.by_weekdays.required' => 'Вкажіть дні тижня (1 — понеділок, 7 — неділя).',
            'repeat.by_weekdays.*.between' => 'День тижня має бути від 1 (Пн) до 7 (Нд).',
            'repeat.end_date.required' => 'Вкажіть дату закінчення періоду генерації.',
            'repeat.frequency.required' => 'Вкажіть періодичність (daily або weekly).',
            'repeat.count.required' => 'Вкажіть кількість занять.',
            'repeat.by_weekdays.prohibited' => 'Для режиму daily/weekly не передавайте by_weekdays.',
            'repeat.end_date.prohibited' => 'Для режиму daily/weekly не передавайте end_date.',
        ];
    }

    private function usesWeekdaysMode(): bool
    {
        $byWeekdays = $this->input('repeat.by_weekdays');

        return is_array($byWeekdays) && count($byWeekdays) > 0;
    }
}
