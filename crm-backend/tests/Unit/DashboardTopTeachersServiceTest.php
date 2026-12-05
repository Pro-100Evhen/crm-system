<?php

namespace Tests\Unit;

use App\Models\Group;
use App\Models\User;
use App\Services\DashboardTopTeachersService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class DashboardTopTeachersServiceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);
    }

    public function test_it_returns_teacher_metrics_for_groups_and_hours(): void
    {
        Carbon::setTestNow('2026-06-10 12:00:00');

        $teacherA = User::factory()->create(['name' => 'Anna Teacher']);
        $teacherB = User::factory()->create(['name' => 'Bob Teacher']);

        Group::factory()->active()->create(['teacher_id' => $teacherA->id, 'name' => 'G1']);
        Group::factory()->active()->create(['teacher_id' => $teacherA->id, 'name' => 'G2']);
        Group::factory()->active()->create(['teacher_id' => $teacherB->id, 'name' => 'G3']);

        $metrics = app(DashboardTopTeachersService::class)->listTeachersWithMetrics();

        $byId = collect($metrics)->keyBy('id');

        $this->assertSame(2, $byId[$teacherA->id]['groups_count']);
        $this->assertSame(1, $byId[$teacherB->id]['groups_count']);
        $this->assertArrayHasKey('weekly_hours', $byId[$teacherA->id]);
        $this->assertArrayHasKey('monthly_hours', $byId[$teacherA->id]);
    }
}
