<?php

namespace App\Services;

use App\Models\JobVacancy;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;

class JobVacancyService
{
    /**
     * @return Collection<int, JobVacancy>
     */
    public function listPublished(): Collection
    {
        return JobVacancy::query()
            ->where('is_published', true)
            ->orderByDesc('created_at')
            ->get(['id', 'title', 'description', 'requirements', 'created_at', 'updated_at']);
    }

    public function findPublished(int $id): ?JobVacancy
    {
        return JobVacancy::query()
            ->where('is_published', true)
            ->whereKey($id)
            ->first(['id', 'title', 'description', 'requirements', 'created_at', 'updated_at']);
    }

    /**
     * @return Collection<int, JobVacancy>
     */
    public function listForAdmin(): Collection
    {
        return JobVacancy::query()
            ->withCount([
                'applications',
                'applications as pending_applications_count' => fn ($q) => $q->where('status', 'pending'),
            ])
            ->orderByDesc('created_at')
            ->get();
    }

    public function create(array $data, User $admin): JobVacancy
    {
        return JobVacancy::query()->create([
            ...$data,
            'created_by' => $admin->id,
        ]);
    }

    public function update(JobVacancy $vacancy, array $data): JobVacancy
    {
        $vacancy->update($data);

        return $vacancy->fresh();
    }

    public function delete(JobVacancy $vacancy): void
    {
        $vacancy->delete();
    }
}
