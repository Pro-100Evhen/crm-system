<?php

use App\Support\ChatKinds;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('chats', function (Blueprint $table) {
            $table->string('topic_type', 32)->nullable()->after('topic_slug');
            $table->foreignId('student_id')->nullable()->after('topic_type')->constrained('users')->nullOnDelete();
            $table->boolean('is_system')->default(false)->after('student_id');

            $table->index(['parent_chat_id', 'topic_type']);
            $table->index(['parent_chat_id', 'student_id']);
        });

        Schema::table('messages', function (Blueprint $table) {
            $table->string('file_path')->nullable()->after('message');
            $table->string('file_name')->nullable()->after('file_path');
            $table->string('mime_type', 128)->nullable()->after('file_name');
        });

        DB::table('chats')
            ->where('kind', 'topic')
            ->where('topic_slug', 'homework')
            ->delete();

        $slugToType = [
            'general' => ChatKinds::TOPIC_GENERAL,
            'theory' => ChatKinds::TOPIC_THEORY,
            'video' => ChatKinds::TOPIC_VIDEO,
        ];

        foreach ($slugToType as $slug => $type) {
            DB::table('chats')
                ->where('kind', 'topic')
                ->where('topic_slug', $slug)
                ->update([
                    'topic_type' => $type,
                    'is_system' => true,
                ]);
        }

        DB::table('chats')
            ->where('kind', 'topic')
            ->whereNull('topic_type')
            ->update([
                'topic_type' => ChatKinds::TOPIC_CUSTOM,
                'is_system' => false,
            ]);
    }

    public function down(): void
    {
        Schema::table('messages', function (Blueprint $table) {
            $table->dropColumn(['file_path', 'file_name', 'mime_type']);
        });

        Schema::table('chats', function (Blueprint $table) {
            $table->dropConstrainedForeignId('student_id');
            $table->dropColumn(['topic_type', 'is_system']);
        });
    }
};
