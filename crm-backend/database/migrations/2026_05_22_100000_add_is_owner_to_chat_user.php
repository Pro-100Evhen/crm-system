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

        if (! Schema::hasColumn('chat_user', 'is_owner')) {
            Schema::table('chat_user', function (Blueprint $table) {
                $table->boolean('is_owner')->default(false)->after('user_id');
            });
        }

        $this->backfillOwners();
    }

    public function down(): void
    {
        if (Schema::hasColumn('chat_user', 'is_owner')) {
            Schema::table('chat_user', function (Blueprint $table) {
                $table->dropColumn('is_owner');
            });
        }
    }

    private function backfillOwners(): void
    {
        if (! Schema::hasTable('chats')) {
            return;
        }

        DB::table('chat_user as cu')
            ->join('chats as c', 'c.id', '=', 'cu.chat_id')
            ->whereColumn('cu.user_id', 'c.created_by')
            ->update(['cu.is_owner' => true]);
    }
};
