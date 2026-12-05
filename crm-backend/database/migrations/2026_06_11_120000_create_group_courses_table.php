<?php

use App\Models\Lesson;
use App\Services\LessonSequenceService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('group_courses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->cascadeOnDelete();
            $table->foreignId('course_id')->constrained()->restrictOnDelete();
            $table->date('starts_on')->nullable();
            $table->date('ends_on')->nullable();
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();

            $table->unique(['group_id', 'course_id']);
            $table->index(['course_id', 'archived_at']);
        });

        Schema::table('lessons', function (Blueprint $table) {
            $table->foreignId('group_course_id')
                ->nullable()
                ->after('course_id')
                ->constrained('group_courses')
                ->nullOnDelete();
        });

        $pairs = Lesson::query()
            ->select('group_id', 'course_id')
            ->distinct()
            ->get();

        foreach ($pairs as $pair) {
            $groupCourseId = DB::table('group_courses')->insertGetId([
                'group_id' => $pair->group_id,
                'course_id' => $pair->course_id,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            Lesson::query()
                ->where('group_id', $pair->group_id)
                ->where('course_id', $pair->course_id)
                ->update(['group_course_id' => $groupCourseId]);
        }

        app(LessonSequenceService::class)->backfillAll();
    }

    public function down(): void
    {
        Schema::table('lessons', function (Blueprint $table) {
            $table->dropConstrainedForeignId('group_course_id');
        });

        Schema::dropIfExists('group_courses');
    }
};
