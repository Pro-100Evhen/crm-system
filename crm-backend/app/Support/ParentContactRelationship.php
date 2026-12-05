<?php

namespace App\Support;

final class ParentContactRelationship
{
    public const FATHER = 'father';

    public const MOTHER = 'mother';

    public const GRANDMOTHER = 'grandmother';

    public const GRANDFATHER = 'grandfather';

    public const GUARDIAN = 'guardian';

    public const OTHER = 'other';

    /** @return list<string> */
    public static function keys(): array
    {
        return [
            self::FATHER,
            self::MOTHER,
            self::GRANDMOTHER,
            self::GRANDFATHER,
            self::GUARDIAN,
            self::OTHER,
        ];
    }

    public static function label(string $key, ?string $other = null): string
    {
        if ($key === self::OTHER) {
            $custom = trim((string) $other);

            return $custom !== '' ? $custom : 'Інше';
        }

        return match ($key) {
            self::FATHER => 'Батько',
            self::MOTHER => 'Мати',
            self::GRANDMOTHER => 'Бабуся',
            self::GRANDFATHER => 'Дідусь',
            self::GUARDIAN => 'Опікун',
            default => $key,
        };
    }
}
