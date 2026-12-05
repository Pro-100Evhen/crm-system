<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ProfitAnalyticsApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_fetch_profit_analytics(): void
    {
        config(['profit.revenue_mode' => 'simulated']);
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        $group = Group::factory()->active()->create([
            'teacher_id' => $teacher->id,
            'max_students' => 10,
        ]);
        $student = StudentFactory::new()->create(['tuition_fee' => 8000]);
        $group->students()->attach($student->id);

        $course = Course::factory()->create();
        Lesson::factory()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
            'teacher_id' => $teacher->id,
            'start_time' => now()->subDays(2),
            'end_time' => now()->subDays(2)->addHour(),
            'status' => Lesson::STATUS_COMPLETED,
            'is_closed' => false,
        ]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/analytics/profit?period=month')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.mode', 'simulated')
            ->assertJsonStructure([
                'data' => [
                    'period',
                    'from',
                    'to',
                    'mode',
                    'summary' => [
                        'revenue',
                        'expenses',
                        'profit',
                        'previous_revenue',
                        'previous_expenses',
                        'previous_profit',
                        'change_percent',
                        'profit_change_percent',
                    ],
                    'series',
                    'breakdown' => [
                        'groups' => [
                            '*' => [
                                'group_id',
                                'group_name',
                                'revenue',
                                'expenses',
                                'profit',
                                'students_paid',
                                'students_debtors',
                                'teacher_salary',
                            ],
                        ],
                    ],
                ],
            ])
            ->assertJsonPath('data.summary.revenue', 1000)
            ->assertJsonPath('data.summary.expenses', 500);
    }

    public function test_custom_period_requires_from_and_to(): void
    {
        $admin = $this->createUserWithRole('admin');
        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/analytics/profit?period=custom')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['from', 'to']);
    }

    public function test_teacher_cannot_fetch_profit_analytics(): void
    {
        $teacher = $this->createUserWithRole('teacher');
        Sanctum::actingAs($teacher);

        $this->getJson('/api/admin/analytics/profit?period=month')->assertForbidden();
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
