<?php

namespace Tests\Feature\Api;

use App\Models\Group;
use App\Models\User;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class DashboardApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_fetch_dashboard_stats(): void
    {
        $admin = $this->createUserWithRole('admin');

        Group::factory()->active()->count(2)->create();
        StudentFactory::new()->count(3)->create(['status' => 'active']);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/stats')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonStructure([
                'data' => [
                    'main_stats',
                    'teacher_stats',
                    'chartData',
                    'top_teachers',
                    'recent_activity',
                ],
            ])
            ->assertJsonPath('data.teacher_stats.total_students', 3)
            ->assertJsonPath('data.teacher_stats.active_groups', 2);
    }

    public function test_teacher_cannot_fetch_dashboard_stats(): void
    {
        $teacher = $this->createUserWithRole('teacher');

        Sanctum::actingAs($teacher);

        $this->getJson('/api/admin/stats')->assertForbidden();
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->assignRole($roleName);

        return $user;
    }
}
