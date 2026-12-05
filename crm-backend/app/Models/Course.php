<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Course extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'category',
        'level',
        'code',
        'description',
        'color',
        'teacher_id',
        'archived_at',
    ];

    protected function casts(): array
    {
        return [
            'archived_at' => 'datetime',
        ];
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'teacher_id');
    }

    public function lessons(): HasMany
    {
        return $this->hasMany(Lesson::class);
    }

    public function groupCourses(): HasMany
    {
        return $this->hasMany(GroupCourse::class);
    }

    public function scopeNotArchived(Builder $query): Builder
    {
        return $query->whereNull('archived_at');
    }

    public function scopeArchived(Builder $query): Builder
    {
        return $query->whereNotNull('archived_at');
    }

    public function isArchived(): bool
    {
        return $this->archived_at !== null;
    }

    public function moveToArchive(): void
    {
        if ($this->isArchived()) {
            return;
        }

        $this->archived_at = now();
        $this->save();
    }

    public function restoreFromArchive(): void
    {
        $this->archived_at = null;
        $this->save();
    }

    public function groupsCount(): int
    {
        return (int) $this->groupCourses()->count();
    }

    public function hasBlockingActiveLessons(): bool
    {
        return $this->groupCourses()
            ->notArchived()
            ->whereHas('lessons', function (Builder $query): void {
                $query->where('status', '!=', Lesson::STATUS_CANCELLED)
                    ->where('is_closed', false);
            })
            ->exists();
    }

    public function canBeDeleted(): bool
    {
        return ! $this->hasBlockingActiveLessons();
    }
}
