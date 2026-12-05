<?php

namespace App\Http\Requests\Chat;

use App\Models\Friendship;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AddChatParticipantsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'user_ids' => ['required', 'array', 'min:1'],
            'user_ids.*' => [
                'integer',
                'distinct',
                Rule::exists('users', 'id')->whereNot('id', $this->user()->id),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'user_ids.required' => 'Оберіть хоча б одного користувача.',
            'user_ids.*.exists' => 'Один з обраних користувачів не існує або це ви.',
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $user = $this->user();
            if ($user === null || $user->hasRole('admin')) {
                return;
            }

            $ids = $this->input('user_ids', []);
            if (! is_array($ids)) {
                return;
            }

            foreach ($ids as $index => $rawId) {
                $otherId = (int) $rawId;
                if ($otherId <= 0) {
                    continue;
                }

                if (! $this->hasAcceptedFriendship($user->id, $otherId)) {
                    $validator->errors()->add(
                        "user_ids.$index",
                        'Можна додавати лише прийнятих друзів.',
                    );
                }
            }
        });
    }

    private function hasAcceptedFriendship(int $selfId, int $otherId): bool
    {
        return Friendship::query()
            ->where('status', Friendship::STATUS_ACCEPTED)
            ->where(function ($q) use ($selfId, $otherId): void {
                $q->where(function ($q) use ($selfId, $otherId): void {
                    $q->where('user_id', $selfId)->where('friend_id', $otherId);
                })->orWhere(function ($q) use ($selfId, $otherId): void {
                    $q->where('user_id', $otherId)->where('friend_id', $selfId);
                });
            })
            ->exists();
    }
}
