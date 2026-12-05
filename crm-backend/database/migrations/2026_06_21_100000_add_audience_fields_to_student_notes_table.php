<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('student_notes', function (Blueprint $table) {
            $table->boolean('is_active')->default(true)->after('color');
            $table->json('audience_roles')->nullable()->after('is_active');
            $table->json('audience_user_ids')->nullable()->after('audience_roles');
        });
    }

    public function down(): void
    {
        Schema::table('student_notes', function (Blueprint $table) {
            $table->dropColumn(['is_active', 'audience_roles', 'audience_user_ids']);
        });
    }
};
