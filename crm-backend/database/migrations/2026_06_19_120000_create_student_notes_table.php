<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student_notes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->text('body');
            $table->string('type', 32)->default('info');
            $table->string('color', 7)->nullable();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['student_id', 'type']);
            $table->index('created_by');
        });

        $studentRoleId = DB::table('roles')
            ->where('name', 'student')
            ->where('guard_name', 'web')
            ->value('id');

        if ($studentRoleId === null) {
            return;
        }

        $fallbackUserId = DB::table('users')->orderBy('id')->value('id');

        if ($fallbackUserId === null) {
            return;
        }

        DB::table('users')
            ->whereIn('id', function ($query) use ($studentRoleId): void {
                $query->select('model_id')
                    ->from('model_has_roles')
                    ->where('role_id', $studentRoleId)
                    ->where('model_type', User::class);
            })
            ->whereNotNull('additional_info')
            ->where('additional_info', '!=', '')
            ->orderBy('id')
            ->chunkById(100, function ($users) use ($fallbackUserId): void {
                $rows = [];

                foreach ($users as $user) {
                    $rows[] = [
                        'student_id' => $user->id,
                        'body' => $user->additional_info,
                        'type' => 'info',
                        'color' => null,
                        'created_by' => $fallbackUserId,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ];
                }

                if ($rows !== []) {
                    DB::table('student_notes')->insert($rows);
                }
            });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_notes');
    }
};
