<?php

use App\Models\Lesson;
use App\Services\LessonSequenceService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('lessons', function (Blueprint $table) {
            $table->unsignedInteger('lesson_number')->nullable()->after('course_id');
            $table->index(['group_id', 'course_id', 'lesson_number'], 'lessons_group_course_number_idx');
        });

        $pairs = Lesson::query()
            ->select('group_id', 'course_id')
            ->distinct()
            ->get();

        /** @var LessonSequenceService $service */
        $service = app(LessonSequenceService::class);

        foreach ($pairs as $pair) {
            $service->recalculateForGroupCourse((int) $pair->group_id, (int) $pair->course_id);
        }
    }

    public function down(): void
    {
        Schema::table('lessons', function (Blueprint $table) {
            $table->dropIndex('lessons_group_course_number_idx');
            $table->dropColumn('lesson_number');
        });
    }
};
