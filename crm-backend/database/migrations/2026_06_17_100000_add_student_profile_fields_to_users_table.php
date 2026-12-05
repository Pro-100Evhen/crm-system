<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('phone')->nullable()->after('status');
            $table->text('additional_info')->nullable()->after('phone');
            $table->json('social_media')->nullable()->after('additional_info');
            $table->decimal('tuition_fee', 10, 2)->nullable()->after('social_media');
            $table->boolean('is_password_reset_required')->default(false)->after('tuition_fee');
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropSoftDeletes();
            $table->dropColumn(['phone', 'additional_info', 'social_media', 'tuition_fee', 'is_password_reset_required']);
        });
    }
};
