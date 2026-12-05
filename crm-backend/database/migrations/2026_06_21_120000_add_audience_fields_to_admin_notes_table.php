<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('admin_notes', function (Blueprint $table) {
            $table->json('audience_roles')->nullable()->after('is_pinned');
            $table->json('audience_user_ids')->nullable()->after('audience_roles');
        });
    }

    public function down(): void
    {
        Schema::table('admin_notes', function (Blueprint $table) {
            $table->dropColumn(['audience_roles', 'audience_user_ids']);
        });
    }
};
