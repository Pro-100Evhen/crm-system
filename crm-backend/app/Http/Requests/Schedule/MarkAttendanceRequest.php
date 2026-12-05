<?php

namespace App\Http\Requests\Schedule;

use App\Models\AttendanceRecord;
use App\Models\Lesson;
use App\Rules\ExistsStudent;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class MarkAttendanceRequest extends FormRequest
{
    public function authorize(): bool
    {
        $lesson = $this->route('lesson');

        return $lesson instanceof Lesson && $this->user()?->can('markAttendance', $lesson);
    }

    public function rules(): array
    {
        return [
            'records' => ['required', 'array', 'min:1'],
            'records.*.student_id' => ['required', 'integer', new ExistsStudent],
            'records.*.status' => ['required', 'string', Rule::in(AttendanceRecord::STATUSES)],
            'records.*.grade' => ['nullable', 'integer', 'min:0', 'max:12'],
            'records.*.notes' => ['nullable', 'string', 'max:2000'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v): void {
            if ($v->errors()->isNotEmpty()) {
                return;
            }

            $lesson = $this->route('lesson');
            if (! $lesson instanceof Lesson) {
                return;
            }

            $lesson->loadMissing('group.students');
            $allowedIds = $lesson->group->students->pluck('id')->map(fn ($id) => (int) $id)->all();
            $records = $this->input('records', []);

            foreach ($records as $index => $row) {
                $studentId = (int) ($row['student_id'] ?? 0);
                if ($studentId > 0 && ! in_array($studentId, $allowedIds, true)) {
                    $v->errors()->add(
                        "records.{$index}.student_id",
                        'Студент не належить до групи цього заняття.',
                    );
                }
            }
        });
    }

    public function messages(): array
    {
        return [
            'records.required' => 'Передайте масив records з відвідуваністю.',
            'records.min' => 'Додайте хоча б один запис відвідуваності.',
            'records.*.student_id.required' => 'Вкажіть student_id.',
            'records.*.status.required' => 'Вкажіть статус відвідуваності.',
            'records.*.status.in' => 'Статус має бути: present, absent, late або excused.',
            'records.*.grade.integer' => 'Оцінка має бути цілим числом.',
            'records.*.grade.min' => 'Оцінка не може бути меншою за 0.',
            'records.*.grade.max' => 'Оцінка не може бути більшою за 12.',
        ];
    }
}
