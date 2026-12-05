<?php

namespace App\Support;

final class ChatKinds
{
    public const DIRECT = 'direct';

    public const FRIEND_GROUP = 'group';

    public const CLASS_ROOM = 'class';

    public const TOPIC = 'topic';

    public const MEMBER_ROLES = ['owner', 'admin', 'member', 'observer'];

    public const TOPIC_GENERAL = 'general';

    public const TOPIC_THEORY = 'theory';

    public const TOPIC_VIDEO = 'video';

    public const TOPIC_LESSONS = 'lessons';

    public const TOPIC_HOMEWORK_PERSONAL = 'homework_personal';

    public const TOPIC_CUSTOM = 'custom';

    public const SYSTEM_TOPIC_SLUGS = ['general', 'theory', 'video', 'lessons'];

    /** @var list<array{slug: string, title: string, sort_order: int, topic_type: string}> */
    public const DEFAULT_TOPIC_DEFINITIONS = [
        [
            'slug' => 'general',
            'title' => 'Загальний чат',
            'sort_order' => 0,
            'topic_type' => self::TOPIC_GENERAL,
        ],
        [
            'slug' => 'lessons',
            'title' => 'Уроки',
            'sort_order' => 5,
            'topic_type' => self::TOPIC_LESSONS,
        ],
        [
            'slug' => 'theory',
            'title' => 'Теорія',
            'sort_order' => 10,
            'topic_type' => self::TOPIC_THEORY,
        ],
        [
            'slug' => 'video',
            'title' => 'Відео',
            'sort_order' => 15,
            'topic_type' => self::TOPIC_VIDEO,
        ],
    ];
}
