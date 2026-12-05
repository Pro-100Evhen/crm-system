<?php

namespace App\Http\Requests\Admin;

use App\Support\RoleAccess;
use Illuminate\Foundation\Http\FormRequest;

class TransferGroupStudentRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null && RoleAccess::canManageGroupRoster($user);
    }

    public function rules(): array
    {
        return [
            'to_group_id' => ['required', 'integer', 'exists:groups,id'],
        ];
    }
}
