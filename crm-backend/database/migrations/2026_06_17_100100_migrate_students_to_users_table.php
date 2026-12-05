<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;

return new class extends Migration
{
    /** @var list<string> */
    private array $tablesWithStudentFk = [
        'group_student',
        'payments',
        'attendance_records',
        'group_enrollment_history',
        'group_waitlist',
    ];

    public function up(): void
    {
        if (! Schema::hasTable('students')) {
            return;
        }

        Role::firstOrCreate(['name' => 'student', 'guard_name' => 'web']);

        /** @var array<int, int> $idMap old student id => new user id */
        $idMap = [];

        $students = DB::table('students')->orderBy('id')->get();
        $usedEmails = User::query()->pluck('email')->flip();

        foreach ($students as $student) {
            $email = $this->resolveEmail($student, $usedEmails);
            $usedEmails[$email] = true;

            $userId = DB::table('users')->insertGetId([
                'name' => $student->name,
                'email' => $email,
                'email_verified_at' => null,
                'password' => Hash::make(Str::random(32)),
                'status' => $student->status ?? 'active',
                'phone' => $student->phone,
                'additional_info' => $student->additional_info,
                'social_media' => $student->social_media !== null
                    ? json_encode(json_decode($student->social_media, true))
                    : null,
                'tuition_fee' => $student->tuition_fee,
                'remember_token' => null,
                'created_at' => $student->created_at,
                'updated_at' => $student->updated_at,
                'deleted_at' => $student->deleted_at,
            ]);

            DB::table('model_has_roles')->insert([
                'role_id' => Role::where('name', 'student')->value('id'),
                'model_type' => User::class,
                'model_id' => $userId,
            ]);

            $idMap[(int) $student->id] = $userId;
        }

        foreach ($this->tablesWithStudentFk as $table) {
            if (! Schema::hasTable($table)) {
                continue;
            }

            $this->dropStudentForeignKey($table);

            foreach ($idMap as $oldId => $newId) {
                DB::table($table)->where('student_id', $oldId)->update(['student_id' => $newId]);
            }

            Schema::table($table, function (Blueprint $blueprint): void {
                $blueprint->foreign('student_id')->references('id')->on('users')->cascadeOnDelete();
            });
        }

        Schema::dropIfExists('students');
    }

    public function down(): void
    {
        // Irreversible: students are merged into users.
    }

    private function resolveEmail(object $student, \Illuminate\Support\Collection $usedEmails): string
    {
        $candidate = $student->email ?: "student-{$student->id}@migrated.local";

        if (! $usedEmails->has($candidate)) {
            return $candidate;
        }

        do {
            $candidate = "student-{$student->id}-".Str::lower(Str::random(6)).'@migrated.local';
        } while ($usedEmails->has($candidate));

        return $candidate;
    }

    private function dropStudentForeignKey(string $table): void
    {
        $foreignKeys = DB::select(
            'SELECT CONSTRAINT_NAME
             FROM information_schema.KEY_COLUMN_USAGE
             WHERE TABLE_SCHEMA = DATABASE()
               AND TABLE_NAME = ?
               AND COLUMN_NAME = ?
               AND REFERENCED_TABLE_NAME IS NOT NULL',
            [$table, 'student_id'],
        );

        foreach ($foreignKeys as $foreignKey) {
            Schema::table($table, function (Blueprint $blueprint) use ($foreignKey): void {
                $blueprint->dropForeign($foreignKey->CONSTRAINT_NAME);
            });
        }
    }
};
