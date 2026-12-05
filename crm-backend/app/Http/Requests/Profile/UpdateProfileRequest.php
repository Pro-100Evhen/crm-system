<?php

namespace App\Http\Requests\Profile;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        $rules = [
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users')->ignore($this->user()->id),
            ],
            'phone' => ['nullable', 'string', 'max:50'],
            'presence_status' => ['sometimes', 'string', Rule::in(User::PRESENCE_STATUSES)],
            'presence_note' => ['nullable', 'string', 'max:120'],
        ];

        if ($this->user()?->hasRole('teacher')) {
            $rules['specialization'] = ['nullable', 'string', 'max:255'];
            $rules['weekly_load'] = ['nullable', 'integer', 'min:0', 'max:168'];
        }

        return $rules;
    }
}
