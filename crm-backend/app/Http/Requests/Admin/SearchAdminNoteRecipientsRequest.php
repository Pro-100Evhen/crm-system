<?php

namespace App\Http\Requests\Admin;

use App\Support\AdminNoteAudience;
use App\Support\RoleAccess;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SearchAdminNoteRecipientsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null && RoleAccess::canAccessAdminNotes($this->user());
    }

    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:120'],
            'roles' => ['nullable', 'array'],
            'roles.*' => ['string', Rule::in(AdminNoteAudience::ROLES)],
        ];
    }
}
