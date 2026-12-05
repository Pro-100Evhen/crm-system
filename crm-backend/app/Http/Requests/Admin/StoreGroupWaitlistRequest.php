<?php

namespace App\Http\Requests\Admin;

use App\Rules\ExistsStudent;
use App\Support\RoleAccess;
use Illuminate\Foundation\Http\FormRequest;

class StoreGroupWaitlistRequest extends FormRequest
{
    public function authorize(): bool
    {
        return RoleAccess::canManageGroupRoster($this->user());
    }

    public function rules(): array
    {
        return [
            'student_id' => ['required', 'integer', new ExistsStudent],
        ];
    }
}
