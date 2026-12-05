<?php

namespace App\Http\Requests\Chat;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class MuteChatUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'duration_minutes' => ['nullable', 'integer', 'min:1', 'max:525600'],
            'muted_until' => ['nullable', 'date', 'after:now'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v): void {
            $hasDuration = $this->filled('duration_minutes');
            $hasUntil = $this->filled('muted_until');

            if ($hasDuration && $hasUntil) {
                $v->errors()->add('duration_minutes', 'Оберіть або тривалість, або дату закінчення.');
            }

            if (! $hasDuration && ! $hasUntil) {
                $v->errors()->add('duration_minutes', 'Вкажіть тривалість мута або дату закінчення.');
            }
        });
    }
}
