<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('lessons', function (Blueprint $table) {
            $table->json('reminder_stages_sent')->nullable()->after('meeting_url');
        });

        Schema::table('lessons', function (Blueprint $table) {
            $table->dropIndex(['reminder_sent_at', 'start_time']);
            $table->dropColumn('reminder_sent_at');
            $table->index('start_time');
        });
    }

    public function down(): void
    {
        Schema::table('lessons', function (Blueprint $table) {
            $table->timestamp('reminder_sent_at')->nullable()->after('meeting_url');
            $table->dropIndex(['start_time']);
            $table->dropColumn('reminder_stages_sent');
            $table->index(['reminder_sent_at', 'start_time']);
        });
    }
};
