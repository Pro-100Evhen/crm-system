<?php

namespace Tests\Unit;

use App\Models\User;
use App\Services\StudentAccessService;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class StudentAccessServiceTest extends TestCase
{
    use RefreshDatabase;

    private StudentAccessService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->service = app(StudentAccessService::class);
    }

    public function test_must_reset_password_only_for_students_with_flag(): void
    {
        $student = StudentFactory::new()->create(['is_password_reset_required' => true]);
        $teacher = $this->createUserWithRole('teacher');

        $this->assertTrue($this->service->mustResetPassword($student));
        $this->assertFalse($this->service->mustResetPassword($teacher));
    }

    public function test_allows_password_reset_bypass_routes_for_forced_reset_student(): void
    {
        $student = StudentFactory::new()->create(['is_password_reset_required' => true]);

        $this->assertTrue($this->service->allowsAccessDuringPasswordReset(
            $student,
            Request::create('/api/user', 'GET'),
        ));
    }

    public function test_blocks_other_routes_for_forced_reset_student(): void
    {
        $student = StudentFactory::new()->create(['is_password_reset_required' => true]);

        $this->assertFalse($this->service->allowsAccessDuringPasswordReset(
            $student,
            Request::create('/api/student/'.$student->id.'/dashboard', 'GET'),
        ));
    }

    public function test_allows_logout_for_forced_reset_student(): void
    {
        $student = StudentFactory::new()->create(['is_password_reset_required' => true]);

        $this->assertTrue($this->service->allowsAccessDuringPasswordReset(
            $student,
            Request::create('/logout', 'POST'),
        ));
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->assignRole($roleName);

        return $user;
    }
}
