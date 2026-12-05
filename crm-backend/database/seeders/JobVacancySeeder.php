<?php

namespace Database\Seeders;

use App\Models\JobVacancy;
use App\Models\User;
use Illuminate\Database\Seeder;

class JobVacancySeeder extends Seeder
{
    public function run(): void
    {
        $adminId = User::role('admin')->value('id');

        $vacancies = [
            [
                'title' => 'Викладач англійської мови',
                'description' => 'Шукаємо викладача для проведення групових та індивідуальних занять з англійської мови для дорослих.',
                'requirements' => "Досвід викладання від 2 років\nСертифікат TEFL/CELTA — перевага\nВолодіння рівнем B2+",
                'is_published' => true,
            ],
            [
                'title' => 'Викладач німецької мови',
                'description' => 'Потрібен викладач для вечірніх груп рівня A2–B1.',
                'requirements' => "Освіта філолога або педагога\nДосвід роботи з дорослими\nГотовність до гнучкого графіка",
                'is_published' => true,
            ],
        ];

        foreach ($vacancies as $row) {
            JobVacancy::query()->firstOrCreate(
                ['title' => $row['title']],
                [
                    ...$row,
                    'created_by' => $adminId,
                ],
            );
        }
    }
}
