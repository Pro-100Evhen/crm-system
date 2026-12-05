<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('lessons')
            ->where('is_closed', true)
            ->where('status', '!=', 'cancelled')
            ->update(['status' => 'cancelled']);

        DB::table('lessons')
            ->where('status', 'closed')
            ->update(['status' => 'scheduled']);
    }

    public function down(): void
    {
        // Не відновлюємо is_closed — дані втрачені безповоротно.
    }
};
