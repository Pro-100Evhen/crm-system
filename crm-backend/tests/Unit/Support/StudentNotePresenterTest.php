<?php

namespace Tests\Unit\Support;

use App\Models\StudentNote;
use App\Support\StudentNotePresenter;
use Tests\TestCase;

class StudentNotePresenterTest extends TestCase
{
    public function test_groups_notes_by_type_and_falls_back_unknown_type_to_info(): void
    {
        $infoNote = new StudentNote([
            'id' => 1,
            'body' => 'Info body',
            'type' => 'info',
            'color' => null,
        ]);
        $infoNote->id = 1;

        $legacyNote = new StudentNote([
            'id' => 2,
            'body' => 'Legacy body',
            'type' => 'unknown-type',
            'color' => null,
        ]);
        $legacyNote->id = 2;

        $grouped = StudentNotePresenter::groupByType(collect([$infoNote, $legacyNote]));

        $this->assertSame('Info body', $grouped['info'][0]['body']);
        $this->assertSame('Legacy body', $grouped['info'][1]['body']);
        $this->assertSame([], $grouped['alert']);
    }
}
