<?php

namespace App\Http\Requests\Admin;

use App\Rules\ExistsStudent;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BulkGroupRosterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasRole('admin') ?? false;
    }

    public function rules(): array
    {
        return [
            'action' => ['required', 'string', Rule::in(['transfer', 'update_monthly_fee'])],
            'student_ids' => ['required', 'array', 'min:1'],
            'student_ids.*' => ['integer', new ExistsStudent],
            'to_group_id' => ['required_if:action,transfer', 'integer', 'exists:groups,id'],
            'monthly_fee' => ['required_if:action,update_monthly_fee', 'numeric', 'min:0'],
        ];
    }
}
