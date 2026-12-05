<?php

namespace Database\Seeders;

use App\Models\Course;
use Illuminate\Database\Seeder;

class CourseSeeder extends Seeder
{
    /**
     * Кольори свідомо відрізняються від статусів занять:
     * scheduled #3B82F6, in_progress #EAB308, completed #22C55E, cancelled #EF4444.
     *
     * @var list<array{
     *     name: string,
     *     code: string,
     *     color: string,
     *     category: string,
     *     level: string,
     *     description: string
     * }>
     */
    private const GROUP_COURSES = [
        [
            'name' => 'English A1',
            'code' => 'GRP-EN-A1',
            'color' => '#6366F1',
            'category' => 'Мови',
            'level' => 'A1',
            'description' => 'Англійська для групи English A1.',
        ],
        [
            'name' => 'German A1',
            'code' => 'GRP-DE-A1',
            'color' => '#8B5CF6',
            'category' => 'Мови',
            'level' => 'A1',
            'description' => 'Німецька для групи German A1.',
        ],
        [
            'name' => 'French A2',
            'code' => 'GRP-FR-A2',
            'color' => '#EC4899',
            'category' => 'Мови',
            'level' => 'A2',
            'description' => 'Французька для групи French A2.',
        ],
        [
            'name' => 'Spanish B1',
            'code' => 'GRP-ES-B1',
            'color' => '#14B8A6',
            'category' => 'Мови',
            'level' => 'B1',
            'description' => 'Іспанська для групи Spanish B1.',
        ],
        [
            'name' => 'English B2',
            'code' => 'GRP-EN-B2',
            'color' => '#7C3AED',
            'category' => 'Мови',
            'level' => 'B2',
            'description' => 'Англійська для групи English B2.',
        ],
        [
            'name' => 'German B2',
            'code' => 'GRP-DE-B2',
            'color' => '#DB2777',
            'category' => 'Мови',
            'level' => 'B2',
            'description' => 'Німецька для групи German B2.',
        ],
        [
            'name' => 'French B2',
            'code' => 'GRP-FR-B2',
            'color' => '#F97316',
            'category' => 'Мови',
            'level' => 'B2',
            'description' => 'Французька для групи French B2.',
        ],
        [
            'name' => 'Italian C1',
            'code' => 'GRP-IT-C1',
            'color' => '#06B6D4',
            'category' => 'Мови',
            'level' => 'C1',
            'description' => 'Італійська для групи Italian C1.',
        ],
        [
            'name' => 'English C1',
            'code' => 'GRP-EN-C1',
            'color' => '#4F46E5',
            'category' => 'Мови',
            'level' => 'C1',
            'description' => 'Англійська для групи English C1.',
        ],
        [
            'name' => 'Mathematics (German A1 archive)',
            'code' => 'GRP-DE-A1-MATH',
            'color' => '#0D9488',
            'category' => 'Точні науки',
            'level' => 'A1',
            'description' => 'Архівний курс математики для демо German A1.',
        ],
    ];

    public function run(): void
    {
        foreach (self::GROUP_COURSES as $row) {
            Course::query()->updateOrCreate(
                ['code' => $row['code']],
                $row,
            );
        }

        $this->command?->info('CourseSeeder: створено/оновлено '.count(self::GROUP_COURSES).' курси з унікальними кольорами.');
    }
}
