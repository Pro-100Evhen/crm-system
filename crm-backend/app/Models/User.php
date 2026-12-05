<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    public const STATUS_PENDING = 'pending';

    public const STATUS_ACTIVE = 'active';

    public const STATUS_REJECTED = 'rejected';

    public const STATUS_TRIAL = 'trial';

    public const STATUS_INACTIVE = 'inactive';

    public const PRESENCE_AVAILABLE = 'available';

    public const PRESENCE_AWAY = 'away';

    public const PRESENCE_VACATION = 'vacation';

    public const PRESENCE_COMMUTING = 'commuting';

    public const PRESENCE_DND = 'dnd';

    public const PRESENCE_IN_MEETING = 'in_meeting';

    public const PRESENCE_STATUSES = [
        self::PRESENCE_AVAILABLE,
        self::PRESENCE_AWAY,
        self::PRESENCE_VACATION,
        self::PRESENCE_COMMUTING,
        self::PRESENCE_DND,
        self::PRESENCE_IN_MEETING,
    ];

    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, LogsActivity, Notifiable, SoftDeletes;

    use HasRoles {
        assignRole as protected spatieAssignRole;
        syncRoles as protected spatieSyncRoles;
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logFillable()
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs()
            ->useLogName('users')
            ->logExcept(['password', 'email', 'remember_token'])
            ->setDescriptionForEvent(fn (string $eventName) => "Пользователь {$this->name} был {$eventName}");
    }

    protected $fillable = [
        'name',
        'email',
        'avatar_path',
        'presence_status',
        'presence_note',
        'last_seen_at',
        'password',
        'status',
        'registration_comment',
        'referral_manager_id',
        'parent_contacts',
        'phone',
        'additional_info',
        'social_media',
        'tuition_fee',
        'is_password_reset_required',
        'specialization',
        'weekly_load',
        'telegram_chat_id',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $appends = [
        'first_name',
        'last_name',
        'avatar_url',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_seen_at' => 'datetime',
            'password' => 'hashed',
            'social_media' => 'array',
            'parent_contacts' => 'array',
            'tuition_fee' => 'decimal:2',
            'is_password_reset_required' => 'boolean',
        ];
    }

    public function referralManager(): BelongsTo
    {
        return $this->belongsTo(self::class, 'referral_manager_id');
    }

    public function referredStudents(): HasMany
    {
        return $this->hasMany(self::class, 'referral_manager_id');
    }

    public function scopeStudents(Builder $query): Builder
    {
        return $query->role('student');
    }

    public function isStudent(): bool
    {
        return $this->hasRole('student');
    }

    public function isActive(): bool
    {
        return $this->status === self::STATUS_ACTIVE;
    }

    public function canAccessSystem(): bool
    {
        $status = $this->status ?? self::STATUS_ACTIVE;

        return in_array($status, [self::STATUS_ACTIVE, self::STATUS_TRIAL], true);
    }

    public function isPendingApproval(): bool
    {
        return $this->status === self::STATUS_PENDING;
    }

    public function isRejected(): bool
    {
        return $this->status === self::STATUS_REJECTED;
    }

    public function loginBlockMessage(): ?string
    {
        if ($this->canAccessSystem()) {
            return null;
        }

        return match ($this->status) {
            self::STATUS_PENDING => 'Ваш аккаунт очікує перевірки адміністратором',
            self::STATUS_REJECTED => 'Вашу заявку відхилено. Ви можете зареєструватися повторно.',
            default => 'Ваш акаунт деактивовано. Зверніться до адміністратора.',
        };
    }

    public function getFirstNameAttribute(): string
    {
        $parts = explode(' ', $this->name, 2);

        return $parts[0] ?? '';
    }

    public function getLastNameAttribute(): string
    {
        $parts = explode(' ', $this->name, 2);

        return $parts[1] ?? '';
    }

    public function getAvatarUrlAttribute(): ?string
    {
        if ($this->avatar_path === null) {
            return null;
        }

        return Storage::disk('public')->url($this->avatar_path);
    }

    public function taughtGroups(): HasMany
    {
        return $this->hasMany(Group::class, 'teacher_id');
    }

    public function groups(): HasMany
    {
        return $this->taughtGroups();
    }

    public function enrolledGroups(): BelongsToMany
    {
        return $this->belongsToMany(Group::class, 'group_student', 'student_id', 'group_id')
            ->withPivot(['grade', 'membership_status', 'monthly_fee', 'left_at'])
            ->withTimestamps();
    }

    public function enrollmentHistory(): HasMany
    {
        return $this->hasMany(GroupEnrollmentHistory::class, 'student_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'student_id');
    }

    public function attendanceRecords(): HasMany
    {
        return $this->hasMany(AttendanceRecord::class, 'student_id');
    }

    public function notes(): HasMany
    {
        return $this->hasMany(StudentNote::class, 'student_id')->latest('updated_at');
    }

    public function lessons(): HasMany
    {
        return $this->hasMany(Lesson::class, 'teacher_id');
    }

    public function chats(): BelongsToMany
    {
        return $this->belongsToMany(Chat::class, 'chat_user')
            ->withPivot([
                'last_read_at',
                'unread_count',
                'history_cleared_at',
                'left_at',
                'is_owner',
                'muted_until',
                'visible_since',
            ])
            ->withTimestamps();
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class);
    }

    public function friendshipsSent(): HasMany
    {
        return $this->hasMany(Friendship::class, 'user_id');
    }

    public function friendshipsReceived(): HasMany
    {
        return $this->hasMany(Friendship::class, 'friend_id');
    }
}
