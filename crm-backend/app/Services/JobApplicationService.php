<?php

namespace App\Services;

use App\Models\JobApplication;
use App\Models\JobVacancy;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class JobApplicationService
{
    public function __construct(
        private readonly JobApplicationNotificationService $notifications,
        private readonly AdminApplicationNotificationService $applicationNotifications,
    ) {}

    /**
     * @param  array{
     *     name: string,
     *     email: string,
     *     phone?: string|null,
     *     cover_letter: string,
     * }  $data
     */
    public function submit(JobVacancy $vacancy, array $data, UploadedFile $cv): JobApplication
    {
        if (! $vacancy->is_published) {
            throw ValidationException::withMessages([
                'vacancy' => ['Вакансія недоступна для відгуку.'],
            ]);
        }

        $email = strtolower($data['email']);

        $pendingExists = JobApplication::query()
            ->where('job_vacancy_id', $vacancy->id)
            ->where('email', $email)
            ->where('status', JobApplication::STATUS_PENDING)
            ->exists();

        if ($pendingExists) {
            throw ValidationException::withMessages([
                'email' => ['Заявка з цим email уже на розгляді для цієї вакансії.'],
            ]);
        }

        $path = $this->storeCv($cv);

        $application = JobApplication::query()->create([
            'job_vacancy_id' => $vacancy->id,
            'name' => $data['name'],
            'email' => $email,
            'phone' => $data['phone'] ?? null,
            'cover_letter' => $data['cover_letter'],
            'cv_path' => $path,
            'cv_original_name' => $cv->getClientOriginalName(),
            'status' => JobApplication::STATUS_PENDING,
        ]);

        $application->load('vacancy:id,title');
        $this->notifications->notifyAdminsAboutNewApplication($application);

        return $application;
    }

    /**
     * @return Collection<int, JobApplication>
     */
    public function listPending(): Collection
    {
        return JobApplication::query()
            ->with('vacancy:id,title')
            ->where('status', JobApplication::STATUS_PENDING)
            ->orderBy('created_at')
            ->get([
                'id',
                'job_vacancy_id',
                'name',
                'email',
                'phone',
                'cover_letter',
                'cv_path',
                'cv_original_name',
                'status',
                'created_at',
            ]);
    }

    public function approve(JobApplication $application, User $admin): JobApplication
    {
        $this->assertPending($application);

        $teacher = $this->resolveTeacherAccount($application);

        $application->update([
            'status' => JobApplication::STATUS_APPROVED,
            'reviewed_by' => $admin->id,
            'reviewed_at' => now(),
            'user_id' => $teacher->id,
        ]);

        $application->load('vacancy:id,title');
        $this->notifications->notifyApplicantApproved($application, $teacher);
        $this->applicationNotifications->dismissJobApplication($application);

        return $application->fresh(['vacancy:id,title', 'user:id,name,email']);
    }

    public function reject(JobApplication $application, User $admin): JobApplication
    {
        $this->assertPending($application);

        $application->update([
            'status' => JobApplication::STATUS_REJECTED,
            'reviewed_by' => $admin->id,
            'reviewed_at' => now(),
        ]);

        $this->applicationNotifications->dismissJobApplication($application);

        return $application->fresh(['vacancy:id,title']);
    }

    public function cvDisk(): string
    {
        return (string) config('job_applications.cv.disk', 'local');
    }

    public function cvDownloadPath(JobApplication $application): ?string
    {
        $disk = $this->cvDisk();
        if (! Storage::disk($disk)->exists($application->cv_path)) {
            return null;
        }

        return $application->cv_path;
    }

    private function assertPending(JobApplication $application): void
    {
        if (! $application->isPending()) {
            throw ValidationException::withMessages([
                'application' => ['Заявку вже опрацьовано.'],
            ]);
        }
    }

    private function storeCv(UploadedFile $cv): string
    {
        $directory = (string) config('job_applications.cv.directory', 'job-applications/cv');
        $filename = Str::uuid()->toString().'.'.$cv->getClientOriginalExtension();

        return $cv->storeAs($directory, $filename, $this->cvDisk());
    }

    private function resolveTeacherAccount(JobApplication $application): User
    {
        $email = strtolower($application->email);
        $existing = User::withTrashed()->where('email', $email)->first();

        if ($existing) {
            if ($existing->trashed()) {
                $existing->restore();
            }

            $existing->fill([
                'name' => $application->name,
                'status' => User::STATUS_ACTIVE,
                'is_password_reset_required' => true,
            ])->save();

            if (! $existing->hasRole('teacher')) {
                $existing->syncRoles(['teacher']);
            }

            return $existing->fresh();
        }

        $user = User::query()->create([
            'name' => $application->name,
            'email' => $email,
            'password' => Hash::make(Str::password(16)),
            'status' => User::STATUS_ACTIVE,
            'is_password_reset_required' => true,
        ]);
        $user->assignRole('teacher');

        return $user;
    }
}
