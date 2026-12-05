<?php

namespace Tests\Unit\Rules;

use App\Models\User;
use App\Rules\ExistsStudent;
use Database\Factories\StudentFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ExistsStudentTest extends TestCase
{
    use RefreshDatabase;

    public function test_passes_for_student_user(): void
    {
        $student = StudentFactory::new()->create();
        $failed = false;

        (new ExistsStudent)->validate('student_id', $student->id, function () use (&$failed): void {
            $failed = true;
        });

        $this->assertFalse($failed);
    }

    public function test_fails_for_non_student_user(): void
    {
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);

        $teacher = User::factory()->create();
        $teacher->assignRole('teacher');

        $message = null;

        (new ExistsStudent)->validate('student_id', $teacher->id, function (string $msg) use (&$message): void {
            $message = $msg;
        });

        $this->assertSame('Обраний користувач не є студентом.', $message);
    }
}
