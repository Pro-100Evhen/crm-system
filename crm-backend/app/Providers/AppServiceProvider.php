<?php

namespace App\Providers;

use App\Models\Chat;
use App\Models\Group;
use App\Models\Lesson;
use App\Models\User;
use App\Observers\GroupObserver;
use App\Observers\LessonObserver;
use App\Observers\LessonReminderObserver;
use App\Policies\ChatPolicy;
use App\Policies\LessonPolicy;
use App\Policies\StudentLifecyclePolicy;
use App\Support\StructuredLog;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Gate::policy(Chat::class, ChatPolicy::class);
        Gate::policy(Lesson::class, LessonPolicy::class);

        Gate::define('updateStudent', function (User $user, User $student): bool {
            return app(StudentLifecyclePolicy::class)->update($user, $student);
        });

        Route::bind('student', function (string $value): User {
            return User::students()->findOrFail($value);
        });

        Lesson::observe(LessonObserver::class);
        Lesson::observe(LessonReminderObserver::class);
        Group::observe(GroupObserver::class);

        if ($this->app->environment('local', 'development')) {
            $extraStateful = [];
            foreach (range(5173, 5180) as $port) {
                $extraStateful[] = "localhost:{$port}";
                $extraStateful[] = "127.0.0.1:{$port}";
            }

            config([
                'sanctum.stateful' => array_values(array_unique(array_merge(
                    config('sanctum.stateful', []),
                    $extraStateful,
                ))),
            ]);
        }

        if (StructuredLog::enabled()) {
            DB::listen(static function ($query): void {
                StructuredLog::write('info', 'db query', [
                    'data' => [
                        'sql' => $query->sql,
                        'params' => $query->bindings,
                        'durationMs' => $query->time,
                    ],
                ]);
            });
        }
    }
}
