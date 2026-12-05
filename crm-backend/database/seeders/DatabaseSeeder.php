<?php

namespace Database\Seeders;

use App\Models\Group;
use App\Models\Payment;
use App\Models\User;
use App\Services\GroupProgressService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Role;

class DatabaseSeeder extends Seeder
{
    /** Статуси груп (латиниця, як у БД та GroupController). */
    public const GROUP_STATUSES = ['pending', 'active', 'finished'];

    public function run(): void
    {
        echo "Запуск глибокої симуляції даних для аналітики...\n";

        DB::statement('SET FOREIGN_KEY_CHECKS=0;');
        DB::table('activity_log')->truncate();
        User::truncate();
        Group::truncate();
        Payment::truncate();
        if (Schema::hasTable('attendance_records')) {
            DB::table('attendance_records')->truncate();
        }
        if (Schema::hasTable('lessons')) {
            DB::table('lessons')->truncate();
        }
        if (Schema::hasTable('group_courses')) {
            DB::table('group_courses')->truncate();
        }
        if (Schema::hasTable('courses')) {
            DB::table('courses')->truncate();
        }
        DB::table('roles')->truncate();
        DB::table('model_has_roles')->truncate();
        DB::table('group_student')->truncate();
        DB::statement('SET FOREIGN_KEY_CHECKS=1;');

        // 1. Ролі без записів у activity_log (ще немає користувача-ініціатора).
        [$adminRole, $teacherRole, $studentRole, $managerRole] = activity()->withoutLogs(function () {
            return [
                Role::create(['name' => 'admin', 'guard_name' => 'web']),
                Role::create(['name' => 'teacher', 'guard_name' => 'web']),
                Role::create(['name' => 'student', 'guard_name' => 'web']),
                Role::create(['name' => 'manager', 'guard_name' => 'web']),
            ];
        });

        // 2. Головний адміністратор без логів створення (щоб не було запису з null causer).
        $admin = activity()->withoutLogs(function () use ($adminRole) {
            $user = User::create([
                'name' => 'Головний Адміністратор',
                'email' => 'admin@example.com',
                'password' => Hash::make('password'),
                'status' => 'active',
            ]);
            $user->assignRole($adminRole);

            return $user;
        });

        activity()->withoutLogs(function () use ($adminRole) {
            foreach (
                [
                    ['name' => 'Admin 2', 'email' => 'admin2@example.com'],
                    ['name' => 'Admin 3', 'email' => 'admin3@example.com'],
                ] as $adminRow
            ) {
                $extraAdmin = User::create([
                    'name' => $adminRow['name'],
                    'email' => $adminRow['email'],
                    'password' => Hash::make('password'),
                    'status' => 'active',
                ]);
                $extraAdmin->assignRole($adminRole);
            }
        });

        // Далі всі події LogsActivity йдуть від імені головного адміна.
        Auth::guard('web')->login($admin);

        // Постійний тестовий менеджер: manager@example.com / password
        $manager = User::create([
            'name' => 'Демо Менеджер',
            'email' => 'manager@example.com',
            'password' => Hash::make('password'),
            'status' => 'active',
        ]);
        $manager->assignRole($managerRole);

        // Постійний тестовий викладач: teacher@example.com — має групи в кабінеті (teacher_id у перших групах).
        $teachers = [
            ['name' => 'Олександр Вчитель', 'email' => 'teacher@example.com'],
            ['name' => 'Ігор Демо', 'email' => 'teacher1@crm.test'],
            ['name' => 'Тетяна Морозова', 'email' => 'teacher2@crm.test'],
            ['name' => 'Олександр Вчитель 2', 'email' => 'teacher2@example.com'],
            ['name' => 'Олександр Вчитель 3', 'email' => 'teacher3@example.com'],
        ];

        $teacherIds = [];
        foreach ($teachers as $t) {
            $user = User::create([
                'name' => $t['name'],
                'email' => $t['email'],
                'password' => Hash::make('password'),
                'status' => 'active',
            ]);
            $user->assignRole($teacherRole);
            $teacherIds[] = $user->id;
        }

        $this->call(JobVacancySeeder::class);

        // 3. Створення груп з різними датами (для графіка) та статусами pending / active / finished
        $groupDefinitions = [
            [
                'name' => 'English A1',
                'months_ago' => 5,
                'status' => 'pending',
                'max_students' => 20,
                'target_students' => 8,
            ],
            [
                'name' => 'German A1',
                'months_ago' => 4,
                'status' => 'pending',
                'max_students' => 15,
                'target_students' => 6,
            ],
            [
                'name' => 'French A2',
                'months_ago' => 4,
                'status' => 'pending',
                'max_students' => 18,
                'target_students' => 10,
            ],
            [
                'name' => 'Spanish B1',
                'months_ago' => 3,
                'status' => 'pending',
                'max_students' => 12,
                'target_students' => 11,
            ],
            [
                'name' => 'English B2',
                'months_ago' => 3,
                'status' => 'active',
                'max_students' => 20,
                'target_students' => 20,
            ],
            [
                'name' => 'German B2',
                'months_ago' => 2,
                'status' => 'active',
                'max_students' => 20,
                'target_students' => 20,
            ],
            [
                'name' => 'French B2',
                'months_ago' => 2,
                'status' => 'active',
                'max_students' => 16,
                'target_students' => 16,
            ],
            [
                'name' => 'Italian C1',
                'months_ago' => 1,
                'status' => 'active',
                'max_students' => 15,
                'target_students' => 15,
            ],
            [
                'name' => 'English C1',
                'months_ago' => 1,
                'status' => 'finished',
                'max_students' => 15,
                'target_students' => 0,
            ],
        ];

        $groups = [];
        foreach ($groupDefinitions as $index => $g) {
            $createdAt = Carbon::now()->startOfMonth()->subMonths($g['months_ago']);
            $groups[] = Group::create([
                'name' => $g['name'],
                'teacher_id' => $teacherIds[$index % count($teacherIds)],
                'status' => $g['status'],
                'max_students' => $g['max_students'],
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ]);
        }

        $this->call(StudentSeeder::class);

        $students = User::students()->orderBy('id')->get();
        $studentCursor = 0;

        foreach ($groupDefinitions as $index => $definition) {
            if ($definition['target_students'] < 1) {
                continue;
            }

            $group = $groups[$index];
            $group->students()->detach();

            $attachIds = $students
                ->slice($studentCursor, $definition['target_students'])
                ->pluck('id')
                ->all();

            if ($attachIds !== []) {
                $group->students()->attach($attachIds);
                $studentCursor += count($attachIds);
            }
        }

        $finishedGroup = collect($groups)->first(
            static fn (Group $group): bool => $group->status === 'finished',
        );
        if ($finishedGroup !== null) {
            $finishedGroup->moveToArchive();
        }
        $this->call(CourseSeeder::class);
        $this->call(GroupCourseSeeder::class);
        $this->call(LessonAttendanceSeeder::class);
        app(GroupProgressService::class)->recalculateAll();

        echo "Глибоке заповнення завершено. Тепер всі графіки відображатимуть динаміку за півроку!\n";
    }
}
