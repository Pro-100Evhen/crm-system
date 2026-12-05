<?php

namespace App\Http\Requests\Friendship;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SendFriendRequestRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'friend_id' => [
                'required',
                'integer',
                Rule::exists('users', 'id')->whereNot('id', $this->user()->id),
            ],
        ];
    }
}
