<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('chats', function (Blueprint $table) {
            $table->foreignId('group_id')->nullable()->after('created_by')->constrained('groups')->nullOnDelete();
            $table->string('kind', 32)->default('direct')->after('is_group');
            $table->foreignId('parent_chat_id')->nullable()->after('group_id')->constrained('chats')->cascadeOnDelete();
            $table->string('topic_slug', 64)->nullable()->after('title');
            $table->unsignedSmallInteger('sort_order')->default(0)->after('topic_slug');

            $table->index(['kind', 'group_id']);
            $table->index(['parent_chat_id', 'sort_order']);
        });

        Schema::table('chat_user', function (Blueprint $table) {
            $table->string('role', 16)->default('member')->after('is_owner');
            $table->boolean('is_silent')->default(false)->after('role');
            $table->string('source', 32)->nullable()->after('is_silent');
        });

        DB::table('chat_user')->where('is_owner', true)->update(['role' => 'owner']);

        DB::table('chats')->where('is_group', true)->update(['kind' => 'group']);
    }

    public function down(): void
    {
        Schema::table('chat_user', function (Blueprint $table) {
            $table->dropColumn(['role', 'is_silent', 'source']);
        });

        Schema::table('chats', function (Blueprint $table) {
            $table->dropConstrainedForeignId('parent_chat_id');
            $table->dropConstrainedForeignId('group_id');
            $table->dropColumn(['kind', 'topic_slug', 'sort_order']);
        });
    }
};
