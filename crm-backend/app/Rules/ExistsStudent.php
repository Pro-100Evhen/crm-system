<?php

namespace App\Rules;

use App\Models\User;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class ExistsStudent implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! User::students()->whereKey($value)->exists()) {
            $fail('Обраний користувач не є студентом.');
        }
    }
}
