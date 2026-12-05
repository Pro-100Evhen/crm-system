<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Lesson extends Model
{
    use HasFactory;

    public const STATUS_SCHEDULED = 'scheduled';

    public const STATUS_IN_PROGRESS = 'in_progress';

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_CANCELLED = 'cancelled';

    /** @deprecated Легасі в БД; не використовувати */
    public const STATUS_CLOSED = 'closed';

    /** Усі значення status у БД (включно з легасі). */
    public const STATUSES = [
        self::STATUS_SCHEDULED,
        self::STATUS_IN_PROGRESS,
        self::STATUS_COMPLETED,
        self::STATUS_CANCELLED,
        self::STATUS_CLOSED,
    ];

    /** Єдиний статус, який адмін задає вручну. */
    public const MANUAL_STATUSES = [
        self::STATUS_CANCELLED,
    ];

    protected $fillable = [
        'group_id',
        'course_id',
        'group_course_id',
        'lesson_number',
        'teacher_id',
        'start_time',
        'end_time',
        'status',
        'is_closed',
        'meeting_url',
        'reminder_stages_sent',
        'reminder_message_id',
    ];

    protected $casts = [
        'start_time' => 'datetime',
        'end_time' => 'datetime',
        'is_closed' => 'boolean',
        'reminder_stages_sent' => 'array',
    ];

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function groupCourse(): BelongsTo
    {
        return $this->belongsTo(GroupCourse::class);
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'teacher_id');
    }

    public function attendanceRecords(): HasMany
    {
        return $this->hasMany(AttendanceRecord::class);
    }

    /**
     * Заняття, де викладач — явний teacher_id або закріплений за групою.
     */
    public function scopeActiveForNumbering(Builder $query): Builder
    {
        return $query
            ->where('status', '!=', self::STATUS_CANCELLED)
            ->where('is_closed', false);
    }

    /**
     * До початку ≤ 60 хв або заняття вже триває (вікно нагадувань у чаті).
     */
    public function scopeInReminderWindow(Builder $query, ?\Illuminate\Support\Carbon $now = null): Builder
    {
        $now ??= now();

        return $query
            ->where('status', '!=', self::STATUS_CANCELLED)
            ->where('is_closed', false)
            ->where(function (Builder $outer) use ($now): void {
                $outer->where(function (Builder $inner) use ($now): void {
                    $inner->where('start_time', '>', $now)
                        ->where('start_time', '<=', $now->copy()->addHour());
                })->orWhere(function (Builder $inner) use ($now): void {
                    $inner->where('start_time', '<=', $now)
                        ->where('end_time', '>', $now);
                });
            });
    }

    public function scopeForEffectiveTeacher(Builder $query, int $teacherId): Builder
    {
        return $query->where(function (Builder $q) use ($teacherId): void {
            $q->where('teacher_id', $teacherId)
                ->orWhere(function (Builder $inner) use ($teacherId): void {
                    $inner->whereNull('teacher_id')
                        ->whereHas('group', fn (Builder $g) => $g->where('teacher_id', $teacherId));
                });
        });
    }

    /** Викладач заняття: явний teacher_id або закріплений за групою. */
    public function effectiveTeacherId(): ?int
    {
        if ($this->teacher_id !== null) {
            return (int) $this->teacher_id;
        }

        if ($this->relationLoaded('group')) {
            return $this->group?->teacher_id ? (int) $this->group->teacher_id : null;
        }

        return $this->group()->value('teacher_id');
    }

    public function isCancelled(): bool
    {
        if ($this->status === self::STATUS_CANCELLED) {
            return true;
        }

        // Легасі: is_closed трактуємо як скасоване.
        return (bool) $this->is_closed;
    }

    public static function computeStatusFromTime(
        \Illuminate\Support\Carbon $start,
        \Illuminate\Support\Carbon $end,
        ?\Illuminate\Support\Carbon $now = null,
    ): string {
        $now ??= now();

        if ($now->lt($start)) {
            return self::STATUS_SCHEDULED;
        }

        if ($now->lt($end)) {
            return self::STATUS_IN_PROGRESS;
        }

        return self::STATUS_COMPLETED;
    }

    /** Ефективний статус для API/UI: скасоване або обчислене за часом. */
    public function resolveEffectiveStatus(?\Illuminate\Support\Carbon $now = null): string
    {
        if ($this->isCancelled()) {
            return self::STATUS_CANCELLED;
        }

        return self::computeStatusFromTime($this->start_time, $this->end_time, $now);
    }

    /**
     * @return list<string>
     */
    public function reminderStagesSent(): array
    {
        return array_values(array_filter(
            $this->reminder_stages_sent ?? [],
            fn ($stage) => is_string($stage) && $stage !== '',
        ));
    }

    public function hasReminderStage(string $stage): bool
    {
        return in_array($stage, $this->reminderStagesSent(), true);
    }

    public function markReminderStageSent(string $stage): void
    {
        $stages = $this->reminderStagesSent();

        if (! in_array($stage, $stages, true)) {
            $stages[] = $stage;
        }

        $this->forceFill(['reminder_stages_sent' => $stages])->saveQuietly();
    }
}
