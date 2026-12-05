<?php

namespace App\Support;

use App\Http\Resources\StudentNoteResource;
use App\Models\StudentNote;
use Illuminate\Support\Collection;

class StudentNotePresenter
{
    /**
     * @param  Collection<int, StudentNote>  $notes
     * @return array<string, list<array<string, mixed>>>
     */
    public static function groupByType(Collection $notes): array
    {
        $grouped = [];

        foreach (StudentNote::TYPES as $type) {
            $grouped[$type] = [];
        }

        foreach ($notes as $note) {
            $type = in_array($note->type, StudentNote::TYPES, true)
                ? $note->type
                : StudentNote::TYPE_INFO;

            $grouped[$type][] = (new StudentNoteResource($note))->resolve();
        }

        return $grouped;
    }
}
