<?php

namespace App\Services;

use App\Models\JobApplication;
use App\Models\User;
use App\Notifications\JobApplicationApprovedNotification;
use App\Notifications\NewJobApplicationNotification;
use Illuminate\Support\Facades\Notification;

class JobApplicationNotificationService
{
    public function notifyAdminsAboutNewApplication(JobApplication $application): void
    {
        $admins = User::role('admin')->get();
        if ($admins->isEmpty()) {
            return;
        }

        Notification::send($admins, new NewJobApplicationNotification($application));
    }

    public function notifyApplicantApproved(JobApplication $application, User $teacher): void
    {
        Notification::route('mail', $application->email)
            ->notify(new JobApplicationApprovedNotification($application, $teacher));
    }
}
