<?php

namespace App\Http\Requests\User;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class UpdateUserPasswordRequest extends FormRequest
{
    public function authorize(): bool
    {
        $actor = $this->user();
        $target = $this->route('user');

        if (! $actor instanceof User || ! $target instanceof User) {
            return false;
        }

        if ($actor->id === $target->id) {
            return true;
        }

        if (! $actor->hasRole('admin')) {
            return false;
        }

        return ! $target->hasRole('admin');
    }

    public function rules(): array
    {
        /** @var User $actor */
        $actor = $this->user();
        /** @var User $target */
        $target = $this->route('user');

        $rules = [
            'password' => ['required', 'confirmed', Password::defaults()],
        ];

        if ($actor->id === $target->id && ! $target->is_password_reset_required) {
            $rules['current_password'] = ['required', 'current_password'];
        }

        return $rules;
    }
}
