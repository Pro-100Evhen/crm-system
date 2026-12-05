<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('group_student', function (Blueprint $table) {
            $table->unique(['group_id', 'student_id'], 'group_student_group_id_student_id_unique');
        });

        Schema::table('attendances', function (Blueprint $table) {
            $table->unique(
                ['student_id', 'group_id', 'lesson_date'],
                'attendances_student_group_lesson_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::table('group_student', function (Blueprint $table) {
            $table->dropUnique('group_student_group_id_student_id_unique');
        });

        Schema::table('attendances', function (Blueprint $table) {
            $table->dropUnique('attendances_student_group_lesson_unique');
        });
    }
};
