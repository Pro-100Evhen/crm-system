<?php

namespace App\Services;

use App\Models\JobApplication;
use App\Models\User;
use App\Support\StructuredLog;
use Illuminate\Notifications\DatabaseNotification;

class AdminApplicationNotificationService
{
    public function dismissRegistrationRequest(User $user): void
    {
        $this->dismissForAdmins('registration_request', 'user_id', $user->id);
    }

    public function dismissJobApplication(JobApplication $application): void
    {
        $this->dismissForAdmins('job_application', 'application_id', $application->id);
    }

    private function dismissForAdmins(string $type, string $metaKey, int $metaValue): void
    {
        $adminIds = User::role('admin')->pluck('id');

        if ($adminIds->isEmpty()) {
            return;
        }

        $updated = DatabaseNotification::query()
            ->where('notifiable_type', User::class)
            ->whereIn('notifiable_id', $adminIds)
            ->whereNull('read_at')
            ->where('data->type', $type)
            ->where('data->meta->'.$metaKey, $metaValue)
            ->update(['read_at' => now()]);

        if ($updated > 0) {
            StructuredLog::domain('application review notifications dismissed', [
                'type' => $type,
                'metaKey' => $metaKey,
                'metaValue' => $metaValue,
                'updated' => $updated,
            ]);
        }
    }
}
