<?php

namespace App\Http\Requests\Student;

use App\Support\StudentNoteAudience;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SearchStudentNoteRecipientsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasAnyRole(['admin', 'teacher', 'manager']) ?? false;
    }

    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:120'],
            'roles' => ['nullable', 'array'],
            'roles.*' => ['string', Rule::in(StudentNoteAudience::ROLES)],
        ];
    }
}
