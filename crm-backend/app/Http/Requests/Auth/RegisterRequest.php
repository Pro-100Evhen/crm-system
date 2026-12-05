<?php

namespace App\Http\Requests\Auth;

use App\Models\User;
use App\Support\ParentContactRelationship;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'last_name' => ['required', 'string', 'max:100'],
            'first_name' => ['required', 'string', 'max:100'],
            'patronymic' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', 'max:20', 'regex:/^\+?[0-9\s\-()]{7,20}$/'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:'.User::class],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'referral_manager_id' => ['required', 'integer', 'exists:users,id'],
            'parent_contacts' => ['required', 'array', 'min:1', 'max:5'],
            'parent_contacts.*.full_name' => ['required', 'string', 'max:255'],
            'parent_contacts.*.phone' => ['required', 'string', 'max:20', 'regex:/^\+?[0-9\s\-()]{7,20}$/'],
            'parent_contacts.*.relationship' => ['required', 'string', Rule::in(ParentContactRelationship::keys())],
            'parent_contacts.*.relationship_other' => ['nullable', 'string', 'max:100'],
            'is_password_reset_required' => ['required', 'boolean'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $contacts = $this->input('parent_contacts', []);

            if (! is_array($contacts)) {
                return;
            }

            foreach ($contacts as $index => $contact) {
                if (! is_array($contact)) {
                    continue;
                }

                if (($contact['relationship'] ?? null) === ParentContactRelationship::OTHER
                    && trim((string) ($contact['relationship_other'] ?? '')) === '') {
                    $validator->errors()->add(
                        "parent_contacts.$index.relationship_other",
                        'Уточніть, хто це.',
                    );
                }
            }
        });
    }
}
