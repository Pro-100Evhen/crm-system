<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class GroupCourse extends Model
{
    use HasFactory;

    public const COMPLETION_IN_PROGRESS = 'in_progress';

    public const COMPLETION_READY_FOR_ARCHIVE = 'ready_for_archive';

    public const COMPLETION_HAS_CANCELLED = 'has_cancelled_lessons';

    public const COMPLETION_ARCHIVED = 'archived';

    protected $fillable = [
        'group_id',
        'course_id',
        'starts_on',
        'ends_on',
        'archived_at',
    ];

    protected function casts(): array
    {
        return [
            'starts_on' => 'date',
            'ends_on' => 'date',
            'archived_at' => 'datetime',
        ];
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function lessons(): HasMany
    {
        return $this->hasMany(Lesson::class);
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

    public function hasCancelledLessons(): bool
    {
        return $this->lessons()
            ->where(function (Builder $query): void {
                $query->where('status', Lesson::STATUS_CANCELLED)
                    ->orWhere('is_closed', true);
            })
            ->exists();
    }

    public function hasFutureScheduledLessons(?Carbon $now = null): bool
    {
        $now ??= now();

        return $this->lessons()
            ->where('status', '!=', Lesson::STATUS_CANCELLED)
            ->where('is_closed', false)
            ->where('start_time', '>', $now)
            ->exists();
    }

    public function isReadyForArchive(?Carbon $now = null): bool
    {
        if ($this->isArchived()) {
            return false;
        }

        if ($this->hasCancelledLessons()) {
            return false;
        }

        $now ??= now();
        $lessons = $this->lessons()->get();

        if ($lessons->isEmpty()) {
            return true;
        }

        foreach ($lessons as $lesson) {
            if ($lesson->isCancelled()) {
                continue;
            }

            $status = $lesson->resolveEffectiveStatus($now);

            if (in_array($status, [Lesson::STATUS_SCHEDULED, Lesson::STATUS_IN_PROGRESS], true)) {
                return false;
            }
        }

        return true;
    }

    public function completionStatus(?Carbon $now = null): string
    {
        if ($this->isArchived()) {
            return self::COMPLETION_ARCHIVED;
        }

        if ($this->hasCancelledLessons()) {
            return self::COMPLETION_HAS_CANCELLED;
        }

        if ($this->isReadyForArchive($now)) {
            return self::COMPLETION_READY_FOR_ARCHIVE;
        }

        return self::COMPLETION_IN_PROGRESS;
    }

    public function moveToArchive(): void
    {
        $this->archived_at = now();
        $this->save();
    }

    public function restoreFromArchive(): void
    {
        $this->archived_at = null;
        $this->save();
    }
}
