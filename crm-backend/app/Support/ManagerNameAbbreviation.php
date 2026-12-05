<?php

namespace App\Support;

final class ManagerNameAbbreviation
{
    public static function fromName(string $name): string
    {
        $parts = preg_split('/\s+/u', trim($name), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $abbreviation = '';

        foreach ($parts as $part) {
            $first = mb_substr($part, 0, 1);
            if ($first !== '') {
                $abbreviation .= mb_strtoupper($first);
            }
        }

        return $abbreviation;
    }
}
