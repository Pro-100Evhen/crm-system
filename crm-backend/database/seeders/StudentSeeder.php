<?php

namespace Database\Seeders;

use App\Models\Group;
use App\Models\Payment;
use App\Models\User;
use Carbon\Carbon;
use Database\Factories\StudentFactory;
use Illuminate\Database\Seeder;

class StudentSeeder extends Seeder
{
    public function run(): void
    {
        $groups = Group::query()->orderBy('created_at')->get();
        if ($groups->isEmpty()) {
            $this->command?->warn('StudentSeeder: групи відсутні, сидинг студентів пропущено.');

            return;
        }

        // Постійний тестовий студент: student@example.com / password
        $demoStudent = User::create([
            'name' => 'Демо Студент',
            'email' => 'student@example.com',
            'password' => 'password',
            'status' => 'active',
            'is_password_reset_required' => true,
        ]);
        $demoStudent->assignRole('student');

        $students = StudentFactory::new()->count(120)->create();
        $students->prepend($demoStudent);

        foreach ($students as $student) {
            $studentCreated = Carbon::parse($student->created_at);

            $availableGroups = $groups->filter(
                static fn (Group $group): bool => $group->created_at <= $studentCreated,
            );

            if ($availableGroups->isEmpty()) {
                $availableGroups = collect([$groups->first()]);
            }

            /** @var Group $assignedGroup */
            $assignedGroup = $availableGroups->random();
            $assignedGroup->students()->attach($student->id);

            $paymentDate = $studentCreated->copy()->startOfMonth();
            while ($paymentDate <= Carbon::now()) {
                Payment::create([
                    'student_id' => $student->id,
                    'amount' => rand(1500, 3000),
                    'paid_at' => $paymentDate->copy()->addDays(rand(1, 10)),
                    'created_at' => $paymentDate->copy()->addDays(rand(1, 10)),
                ]);
                $paymentDate->addMonth();
            }

        }
    }
}
