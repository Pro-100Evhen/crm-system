<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Для БД, где уже выполнена 2026_05_19_100000_create_chats_tables без новых индексов.
 * При migrate:fresh эта миграция безопасно пропустит дубликаты (проверка Schema).
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('chat_user') && ! $this->indexExists('chat_user', 'chat_user_user_id_chat_id_index')) {
            Schema::table('chat_user', function (Blueprint $table) {
                $table->index(['user_id', 'chat_id']);
            });
        }

        if (Schema::hasTable('messages')) {
            Schema::table('messages', function (Blueprint $table) {
                if ($this->indexExists('messages', 'messages_chat_id_created_at_index')) {
                    $table->dropIndex('messages_chat_id_created_at_index');
                }
                if (! $this->indexExists('messages', 'messages_chat_created_id_index')) {
                    $table->index(['chat_id', 'created_at', 'id'], 'messages_chat_created_id_index');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('messages') && $this->indexExists('messages', 'messages_chat_created_id_index')) {
            Schema::table('messages', function (Blueprint $table) {
                $table->dropIndex('messages_chat_created_id_index');
                if (! $this->indexExists('messages', 'messages_chat_id_created_at_index')) {
                    $table->index(['chat_id', 'created_at']);
                }
            });
        }

        if (Schema::hasTable('chat_user') && $this->indexExists('chat_user', 'chat_user_user_id_chat_id_index')) {
            Schema::table('chat_user', function (Blueprint $table) {
                $table->dropIndex(['user_id', 'chat_id']);
            });
        }
    }

    private function indexExists(string $table, string $indexName): bool
    {
        $connection = Schema::getConnection();
        $driver = $connection->getDriverName();

        if ($driver === 'sqlite') {
            $indexes = $connection->select("PRAGMA index_list('{$table}')");

            return collect($indexes)->contains(fn ($row) => ($row->name ?? null) === $indexName);
        }

        $database = $connection->getDatabaseName();
        $result = $connection->select(
            'SELECT COUNT(*) AS aggregate FROM information_schema.statistics WHERE table_schema = ? AND table_name = ? AND index_name = ?',
            [$database, $table, $indexName]
        );

        return (int) ($result[0]->aggregate ?? 0) > 0;
    }
};
