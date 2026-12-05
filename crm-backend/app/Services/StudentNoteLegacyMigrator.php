<?php

namespace App\Services;

use App\Models\StudentNote;
use App\Models\User;
use App\Support\StructuredLog;
use Illuminate\Support\Facades\DB;

class StudentNoteLegacyMigrator
{
    public function migrateIfNeeded(User $student, User $actor): void
    {
        DB::transaction(function () use ($student, $actor): void {
            $lockedStudent = User::query()
                ->whereKey($student->id)
                ->lockForUpdate()
                ->firstOrFail();

            $hasNotes = StudentNote::query()
                ->where('student_id', $lockedStudent->id)
                ->exists();

            if ($hasNotes) {
                return;
            }

            $legacyBody = trim((string) ($lockedStudent->additional_info ?? ''));

            if ($legacyBody === '') {
                return;
            }

            $note = StudentNote::query()->create([
                'student_id' => $lockedStudent->id,
                'body' => $legacyBody,
                'type' => StudentNote::TYPE_INFO,
                'created_by' => $actor->id,
            ]);

            StructuredLog::domain('student note legacy migrated', [
                'noteId' => $note->id,
                'studentId' => $lockedStudent->id,
                'userId' => $actor->id,
            ]);
        });
    }
}
