<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('groups', function (Blueprint $table) {
            $table->string('default_lesson_url', 512)->nullable()->after('telegram_chat_id');
        });

        Schema::table('lessons', function (Blueprint $table) {
            $table->string('meeting_url', 512)->nullable()->after('is_closed');
            $table->timestamp('reminder_sent_at')->nullable()->after('meeting_url');

            $table->index(['reminder_sent_at', 'start_time']);
        });
    }

    public function down(): void
    {
        Schema::table('lessons', function (Blueprint $table) {
            $table->dropIndex(['reminder_sent_at', 'start_time']);
            $table->dropColumn(['meeting_url', 'reminder_sent_at']);
        });

        Schema::table('groups', function (Blueprint $table) {
            $table->dropColumn('default_lesson_url');
        });
    }
};
