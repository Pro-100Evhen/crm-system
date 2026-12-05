<?php

namespace Tests\Support;

use App\Models\Course;
use App\Models\Group;
use App\Models\GroupCourse;
use App\Models\User;
use Database\Factories\StudentFactory;
use Spatie\Permission\Models\Role;

trait CreatesScheduleContext
{
    /**
     * @return array{0: User, 1: Group, 2: Course, 3: User}
     */
    protected function seedScheduleContext(): array
    {
        $admin = $this->createUserWithRole('admin');
        $teacher = $this->createUserWithRole('teacher');

        $group = Group::factory()->create([
            'teacher_id' => $teacher->id,
            'status' => Group::STATUS_ACTIVE,
            'max_students' => 1,
        ]);

        $student = StudentFactory::new()->create();
        $group->students()->attach($student->id);

        $course = Course::query()->create([
            'name' => 'English',
            'category' => 'Мови',
            'level' => 'A1',
            'code' => 'EN-1',
        ]);

        GroupCourse::query()->create([
            'group_id' => $group->id,
            'course_id' => $course->id,
        ]);

        return [$admin, $group, $course, $teacher];
    }

    protected function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->assignRole($roleName);

        return $user;
    }
}
