<?php

namespace App\Services;

use App\Models\User;
use App\Notifications\NewStudentRegistrationNotification;
use App\Notifications\NewTeacherRegistrationNotification;
use App\Notifications\StudentRegistrationApprovedNotification;
use App\Notifications\TeacherRegistrationApprovedNotification;
use App\Support\StructuredLog;
use Illuminate\Support\Facades\Notification;

class RegistrationNotificationService
{
    public function notifyAdminsAboutNewTeacherRequest(User $teacher): void
    {
        $this->notifyAdmins($teacher, new NewTeacherRegistrationNotification($teacher), 'teacher');
    }

    public function notifyAdminsAboutNewStudentRequest(User $student): void
    {
        $this->notifyAdmins($student, new NewStudentRegistrationNotification($student), 'student');
    }

    public function notifyTeacherApproved(User $teacher): void
    {
        $teacher->notify(new TeacherRegistrationApprovedNotification);

        StructuredLog::domain('registration approved notification sent', [
            'userId' => $teacher->id,
            'role' => 'teacher',
        ]);
    }

    public function notifyStudentApproved(User $student): void
    {
        $student->notify(new StudentRegistrationApprovedNotification);

        StructuredLog::domain('registration approved notification sent', [
            'userId' => $student->id,
            'role' => 'student',
        ]);
    }

    public function notifyRegistrationApproved(User $user): void
    {
        if ($user->hasRole('teacher')) {
            $this->notifyTeacherApproved($user);

            return;
        }

        if ($user->hasRole('student')) {
            $this->notifyStudentApproved($user);
        }
    }

    private function notifyAdmins(User $applicant, object $notification, string $role): void
    {
        $admins = User::role('admin')->get();

        if ($admins->isEmpty()) {
            StructuredLog::domain('registration request notification skipped', [
                'userId' => $applicant->id,
                'role' => $role,
                'reason' => 'no_admins',
            ]);

            return;
        }

        Notification::send($admins, $notification);

        StructuredLog::domain('registration request notifications sent', [
            'userId' => $applicant->id,
            'role' => $role,
            'adminIds' => $admins->pluck('id')->all(),
        ]);
    }
}
