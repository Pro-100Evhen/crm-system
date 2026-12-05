<?php

namespace Tests\Feature\Migrations;

use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class MigrateStudentsToUsersTableTest extends TestCase
{
    use RefreshDatabase;

    public function test_migrate_students_to_users_creates_student_users_and_drops_legacy_table(): void
    {
        $this->recreateLegacyStudentsTable();

        $legacyId = DB::table('students')->insertGetId([
            'name' => 'Legacy Student',
            'email' => 'legacy-student@example.com',
            'phone' => '+380501112233',
            'status' => 'trial',
            'additional_info' => 'Migrated info',
            'social_media' => json_encode(['telegram' => '@legacy']),
            'tuition_fee' => 4200,
            'created_at' => now()->subDay(),
            'updated_at' => now()->subDay(),
            'deleted_at' => null,
        ]);

        $migration = require database_path('migrations/2026_06_17_100100_migrate_students_to_users_table.php');
        $migration->up();

        $this->assertFalse(Schema::hasTable('students'));

        $user = User::query()->where('email', 'legacy-student@example.com')->first();

        $this->assertNotNull($user);
        $this->assertTrue($user->hasRole('student'));
        $this->assertSame('Legacy Student', $user->name);
        $this->assertSame('trial', $user->status);
        $this->assertSame('+380501112233', $user->phone);
        $this->assertSame('Migrated info', $user->additional_info);
        $this->assertEquals(4200, (float) $user->tuition_fee);
        $this->assertNotSame($legacyId, $user->id);
    }

    public function test_migrate_students_to_users_generates_unique_email_when_missing(): void
    {
        $this->recreateLegacyStudentsTable();

        DB::table('students')->insert([
            'name' => 'No Email Student',
            'email' => null,
            'phone' => null,
            'status' => 'active',
            'additional_info' => null,
            'social_media' => null,
            'tuition_fee' => null,
            'created_at' => now(),
            'updated_at' => now(),
            'deleted_at' => null,
        ]);

        $migration = require database_path('migrations/2026_06_17_100100_migrate_students_to_users_table.php');
        $migration->up();

        $user = User::students()->where('name', 'No Email Student')->first();

        $this->assertNotNull($user);
        $this->assertStringEndsWith('@migrated.local', $user->email);
    }

    private function recreateLegacyStudentsTable(): void
    {
        Schema::dropIfExists('students');

        Schema::create('students', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('email')->unique()->nullable();
            $table->string('phone')->nullable();
            $table->string('status')->default('active');
            $table->text('additional_info')->nullable();
            $table->json('social_media')->nullable();
            $table->decimal('tuition_fee', 10, 2)->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }
}
