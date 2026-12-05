<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('chat_user')) {
            return;
        }

        if (! Schema::hasColumn('chat_user', 'unread_count')) {
            Schema::table('chat_user', function (Blueprint $table) {
                $table->unsignedInteger('unread_count')->default(0)->after('last_read_at');
            });
        }

        $this->backfillUnreadCounts();
    }

    public function down(): void
    {
        if (Schema::hasColumn('chat_user', 'unread_count')) {
            Schema::table('chat_user', function (Blueprint $table) {
                $table->dropColumn('unread_count');
            });
        }
    }

    /**
     * Однократный пересчёт для существующих данных (эквивалент старой логики COUNT).
     */
    private function backfillUnreadCounts(): void
    {
        $driver = Schema::getConnection()->getDriverName();

        if ($driver === 'sqlite') {
            DB::statement('
                UPDATE chat_user
                SET unread_count = (
                    SELECT COUNT(*)
                    FROM messages
                    WHERE messages.chat_id = chat_user.chat_id
                      AND messages.user_id != chat_user.user_id
                      AND (
                          chat_user.last_read_at IS NULL
                          OR messages.created_at > chat_user.last_read_at
                      )
                )
            ');

            return;
        }

        DB::statement('
            UPDATE chat_user cu
            INNER JOIN (
                SELECT cu2.id AS pivot_id, COUNT(m.id) AS cnt
                FROM chat_user cu2
                LEFT JOIN messages m ON m.chat_id = cu2.chat_id
                    AND m.user_id != cu2.user_id
                    AND (cu2.last_read_at IS NULL OR m.created_at > cu2.last_read_at)
                GROUP BY cu2.id
            ) counts ON counts.pivot_id = cu.id
            SET cu.unread_count = counts.cnt
        ');
    }
};
