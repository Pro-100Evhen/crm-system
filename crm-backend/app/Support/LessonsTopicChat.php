<?php

namespace App\Support;

use App\Models\Chat;

final class LessonsTopicChat
{
    public const TOPIC_SLUG = 'lessons';

    public static function resolveForGroup(int $groupId): ?Chat
    {
        $classChat = Chat::query()
            ->where('group_id', $groupId)
            ->where('kind', ChatKinds::CLASS_ROOM)
            ->whereNull('parent_chat_id')
            ->first();

        if ($classChat === null) {
            return null;
        }

        return Chat::query()
            ->where('parent_chat_id', $classChat->id)
            ->where('topic_slug', self::TOPIC_SLUG)
            ->where('kind', ChatKinds::TOPIC)
            ->first();
    }
}
