<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('group_enrollment_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->foreignId('from_group_id')->nullable()->constrained('groups')->nullOnDelete();
            $table->foreignId('to_group_id')->nullable()->constrained('groups')->nullOnDelete();
            $table->string('action', 32);
            $table->decimal('monthly_fee_before', 10, 2)->nullable();
            $table->decimal('monthly_fee_after', 10, 2)->nullable();
            $table->foreignId('performed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamp('occurred_at');
            $table->timestamps();

            $table->index(['student_id', 'occurred_at']);
            $table->index(['from_group_id', 'occurred_at']);
            $table->index(['to_group_id', 'occurred_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('group_enrollment_history');
    }
};
