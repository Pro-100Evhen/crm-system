<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('attendances');
    }

    public function down(): void
    {
        Schema::create('attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->foreignId('group_id')->constrained()->cascadeOnDelete();
            $table->date('lesson_date');
            $table->boolean('is_present')->default(false);
            $table->timestamps();
            $table->unique(
                ['student_id', 'group_id', 'lesson_date'],
                'attendances_student_group_lesson_unique'
            );
        });
    }
};
