<?php

namespace App\Http\Requests\Admin;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        if (! $this->user()?->hasRole('admin')) {
            return false;
        }

        $target = $this->route('user');
        if (is_string($target) || is_numeric($target)) {
            $target = User::find($target);
        }

        if ($target && $target->hasRole('admin') && $this->user()->id !== $target->id) {
            return false;
        }

        return true;
    }

    public function rules(): array
    {
        $routeUser = $this->route('user');
        $userId = $routeUser instanceof User ? $routeUser->id : $routeUser;

        return [
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'email', Rule::unique('users')->ignore($userId)],
            'status' => ['sometimes', 'string', 'in:active,inactive'],
            'specialization' => ['sometimes', 'nullable', 'string', 'max:255'],
            'weekly_load' => ['sometimes', 'integer', 'min:0', 'max:168'],
        ];
    }

    protected function failedAuthorization(): void
    {
        abort(403, 'Цей акаунт є адміністраторським. Ви не можете редагувати самостійні адмін-профілі.');
    }
}
