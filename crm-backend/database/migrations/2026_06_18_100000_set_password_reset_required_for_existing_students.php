<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        User::role('student')->update(['is_password_reset_required' => true]);
    }

    public function down(): void
    {
        User::role('student')->update(['is_password_reset_required' => false]);
    }
};
