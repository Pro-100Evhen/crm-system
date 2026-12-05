<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('referral_manager_id')
                ->nullable()
                ->after('registration_comment')
                ->constrained('users')
                ->nullOnDelete();
            $table->json('parent_contacts')->nullable()->after('referral_manager_id');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('referral_manager_id');
            $table->dropColumn('parent_contacts');
        });
    }
};
