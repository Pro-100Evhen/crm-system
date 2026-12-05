<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('students', function (Blueprint $table): void {
            $table->json('social_media')->nullable()->after('additional_info');
            $table->decimal('tuition_fee', 10, 2)->nullable()->after('social_media');
        });
    }

    public function down(): void
    {
        Schema::table('students', function (Blueprint $table): void {
            $table->dropColumn(['social_media', 'tuition_fee']);
        });
    }
};
