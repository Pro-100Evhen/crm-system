<?php

namespace App\Services;

use App\Models\Group;

class AttendanceAlertRecipientResolver
{
    /**
     * @param  array{group_id: int}  $alert
     */
    public function resolveChatIdForAlert(array $alert): ?string
    {
        $group = Group::query()
            ->with('teacher:id,telegram_chat_id')
            ->find($alert['group_id'] ?? null);

        if ($group === null) {
            return $this->defaultChatId();
        }

        return $this->resolveChatIdForGroup($group);
    }

    public function resolveChatIdForGroup(Group $group): ?string
    {
        if (! empty($group->telegram_chat_id)) {
            return (string) $group->telegram_chat_id;
        }

        if ($group->relationLoaded('teacher') && ! empty($group->teacher?->telegram_chat_id)) {
            return (string) $group->teacher->telegram_chat_id;
        }

        if (! $group->relationLoaded('teacher') && $group->teacher_id) {
            $group->loadMissing('teacher:id,telegram_chat_id');
            if (! empty($group->teacher?->telegram_chat_id)) {
                return (string) $group->teacher->telegram_chat_id;
            }
        }

        return $this->defaultChatId();
    }

    public function defaultChatId(): ?string
    {
        $chatId = config('services.telegram.chat_id');

        return $chatId !== null && $chatId !== '' ? (string) $chatId : null;
    }
}
