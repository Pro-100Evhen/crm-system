<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class TeamDirectoryApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['admin', 'teacher', 'manager', 'student'] as $role) {
            Role::findOrCreate($role);
        }
    }

    public function test_student_cannot_access_team_directory(): void
    {
        $student = User::factory()->create(['status' => User::STATUS_ACTIVE]);
        $student->syncRoles(['student']);

        Sanctum::actingAs($student);

        $this->getJson('/api/team/directory')->assertForbidden();
    }

    public function test_teacher_can_list_staff_with_presence_and_online_state(): void
    {
        $teacher = User::factory()->create([
            'status' => User::STATUS_ACTIVE,
            'presence_status' => User::PRESENCE_AVAILABLE,
            'presence_note' => 'На зміні',
            'last_seen_at' => now(),
        ]);
        $teacher->syncRoles(['teacher']);

        $activeStudent = User::factory()->create([
            'status' => User::STATUS_ACTIVE,
            'presence_status' => User::PRESENCE_VACATION,
            'presence_note' => 'До понеділка',
        ]);
        $activeStudent->syncRoles(['student']);

        $offlineAdmin = User::factory()->create([
            'status' => User::STATUS_ACTIVE,
            'presence_status' => User::PRESENCE_DND,
            'last_seen_at' => now()->subHours(2),
        ]);
        $offlineAdmin->syncRoles(['admin']);

        Sanctum::actingAs($teacher);

        $this->getJson('/api/team/directory')
            ->assertOk()
            ->assertJsonPath('data.summary.total', 2)
            ->assertJsonPath('data.summary.online', 1)
            ->assertJsonPath('data.summary.offline', 1)
            ->assertJsonFragment([
                'id' => $teacher->id,
                'presence_status' => User::PRESENCE_AVAILABLE,
                'presence_note' => 'На зміні',
                'is_online' => true,
            ])
            ->assertJsonMissing(['id' => $activeStudent->id]);
    }

    public function test_directory_can_filter_by_role_presence_and_online_state(): void
    {
        $admin = User::factory()->create([
            'status' => User::STATUS_ACTIVE,
            'last_seen_at' => now(),
        ]);
        $admin->syncRoles(['admin']);

        $teacher = User::factory()->create([
            'status' => User::STATUS_ACTIVE,
            'presence_status' => User::PRESENCE_AWAY,
            'last_seen_at' => now()->subHours(3),
        ]);
        $teacher->syncRoles(['teacher']);

        Sanctum::actingAs($admin);

        $this->getJson('/api/team/directory?role=teacher&presence=away&online=offline')
            ->assertOk()
            ->assertJsonPath('data.summary.total', 1)
            ->assertJsonPath('data.users.0.id', $teacher->id)
            ->assertJsonPath('data.users.0.is_online', false);
    }
}
