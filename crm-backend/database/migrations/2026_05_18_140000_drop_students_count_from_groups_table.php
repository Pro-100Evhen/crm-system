<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('groups', 'students_count')) {
            Schema::table('groups', function (Blueprint $table) {
                $table->dropColumn('students_count');
            });
        }
    }

    public function down(): void
    {
        if (! Schema::hasColumn('groups', 'students_count')) {
            Schema::table('groups', function (Blueprint $table) {
                $table->integer('students_count')->default(0)->after('name');
            });
        }
    }
};
