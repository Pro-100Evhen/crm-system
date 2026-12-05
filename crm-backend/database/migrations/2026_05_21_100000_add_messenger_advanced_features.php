<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('messages', function (Blueprint $table) {
            $table->foreignId('parent_id')
                ->nullable()
                ->after('user_id')
                ->constrained('messages')
                ->nullOnDelete();
            $table->foreignId('forwarded_from_user_id')
                ->nullable()
                ->after('parent_id')
                ->constrained('users')
                ->nullOnDelete();
        });

        Schema::table('chat_user', function (Blueprint $table) {
            $table->timestamp('history_cleared_at')->nullable()->after('unread_count');
            $table->timestamp('left_at')->nullable()->after('history_cleared_at');
        });

        Schema::create('message_reactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('message_id')->constrained('messages')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('reaction', 16);
            $table->timestamps();

            $table->unique(['message_id', 'user_id', 'reaction']);
            $table->index(['message_id', 'reaction']);
        });

        Schema::create('message_user_deleted', function (Blueprint $table) {
            $table->id();
            $table->foreignId('message_id')->constrained('messages')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['message_id', 'user_id']);
            $table->index(['user_id', 'message_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('message_user_deleted');
        Schema::dropIfExists('message_reactions');
        Schema::table('chat_user', function (Blueprint $table) {
            $table->dropColumn(['history_cleared_at', 'left_at']);
        });
        Schema::table('messages', function (Blueprint $table) {
            $table->dropForeign(['parent_id']);
            $table->dropForeign(['forwarded_from_user_id']);
            $table->dropColumn(['parent_id', 'forwarded_from_user_id']);
        });
    }
};
