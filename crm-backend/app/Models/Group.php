<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;

class Group extends Model
{
    use HasFactory, LogsActivity;

    public const STATUS_PENDING = 'pending';

    public const STATUS_ACTIVE = 'active';

    public const STATUS_FINISHED = 'finished';

    protected $fillable = [
        'name',
        'max_students',
        'progress',
        'status',
        'archived_at',
        'teacher_id',
        'telegram_chat_id',
        'default_lesson_url',
    ];

    protected $appends = ['students_count'];

    protected function casts(): array
    {
        return [
            'archived_at' => 'datetime',
        ];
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

    public function isRosterComplete(): bool
    {
        $count = $this->students_count ?? $this->activeStudents()->count();
        $capacity = (int) ($this->max_students ?? 0);

        return $capacity > 0 && $count >= $capacity;
    }

    public function canScheduleLessons(): bool
    {
        if ($this->isArchived() || $this->status !== self::STATUS_ACTIVE) {
            return false;
        }

        return $this->teacher_id !== null && $this->isRosterComplete();
    }

    public function restoreFromArchive(): void
    {
        $this->archived_at = null;

        if ($this->status === 'finished') {
            $this->status = 'active';
        }

        $this->save();
    }

    public function moveToArchive(): void
    {
        if ($this->isArchived()) {
            return;
        }

        $this->status = 'finished';
        $this->archived_at = now();
        $this->save();
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logFillable()
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs()
            ->useLogName('groups')
            ->setDescriptionForEvent(fn (string $eventName) => "Группа '{$this->name}' была {$eventName}");
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'teacher_id');
    }

    public function students(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'group_student', 'group_id', 'student_id')
            ->withPivot(['grade', 'membership_status', 'monthly_fee', 'left_at'])
            ->withTimestamps();
    }

    public function activeStudents(): BelongsToMany
    {
        return $this->students()->wherePivot('membership_status', 'active');
    }

    public function archivedStudents(): BelongsToMany
    {
        return $this->students()->wherePivot('membership_status', 'archived');
    }

    public function waitlistEntries(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(GroupWaitlistEntry::class);
    }

    public function lessons(): HasMany
    {
        return $this->hasMany(Lesson::class);
    }

    public function getStudentsCountAttribute(): int
    {
        if (array_key_exists('students_count', $this->attributes)) {
            return (int) $this->attributes['students_count'];
        }

        if ($this->relationLoaded('students')) {
            return $this->students->count();
        }

        return $this->activeStudents()->count();
    }
}
