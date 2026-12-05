<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admin_notes', function (Blueprint $table) {
            $table->id();
            $table->string('title')->nullable();
            $table->text('body');
            $table->string('type', 32)->default('info');
            $table->string('color', 7)->nullable();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->boolean('is_pinned')->default(false);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['type', 'is_pinned']);
            $table->index('created_by');
        });

        Schema::create('admin_note_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admin_note_id')->constrained('admin_notes')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['admin_note_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_note_user');
        Schema::dropIfExists('admin_notes');
    }
};
