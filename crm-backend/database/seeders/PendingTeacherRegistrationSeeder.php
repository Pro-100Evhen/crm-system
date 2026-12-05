<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class PendingTeacherRegistrationSeeder extends Seeder
{
    public function run(): void
    {
        $pendingTeachers = [
            [
                'name' => 'Марія Коваленко',
                'email' => 'pending.teacher1@example.com',
                'registration_comment' => '5 років досвіду викладання англійської для дорослих. Сертифікат CELTA.',
            ],
            [
                'name' => 'Андрій Шевченко',
                'email' => 'pending.teacher2@example.com',
                'registration_comment' => 'Викладаю німецьку мову 3 роки, працював у мовній школі Berlitz.',
            ],
            [
                'name' => 'Олена Приходько',
                'email' => 'pending.teacher3@example.com',
                'registration_comment' => 'Випускниця філфака, стажування в ліцеї, хочу викладати французьку.',
            ],
        ];

        foreach ($pendingTeachers as $row) {
            $user = User::create([
                'name' => $row['name'],
                'email' => $row['email'],
                'password' => Hash::make('password'),
                'status' => User::STATUS_PENDING,
                'registration_comment' => $row['registration_comment'],
                'is_password_reset_required' => false,
            ]);
            $user->assignRole('teacher');
        }
    }
}
