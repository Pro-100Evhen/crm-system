<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('chat_user', function (Blueprint $table) {
            $table->timestamp('muted_until')->nullable()->after('left_at');
            $table->timestamp('visible_since')->nullable()->after('muted_until');
        });

        DB::table('chat_user')->whereNull('visible_since')->update([
            'visible_since' => DB::raw('COALESCE(created_at, updated_at, NOW())'),
        ]);
    }

    public function down(): void
    {
        Schema::table('chat_user', function (Blueprint $table) {
            $table->dropColumn(['muted_until', 'visible_since']);
        });
    }
};
