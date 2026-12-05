<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class StudentNote extends Model
{
    use SoftDeletes;

    public const TYPE_REMINDER = 'reminder';

    public const TYPE_INFO = 'info';

    public const TYPE_TASK = 'task';

    public const TYPE_ALERT = 'alert';

    /** @var list<string> */
    public const AUDIENCE_ROLES = [
        'admin',
        'teacher',
        'manager',
    ];

    /** @var list<string> */
    public const TYPES = [
        self::TYPE_REMINDER,
        self::TYPE_INFO,
        self::TYPE_TASK,
        self::TYPE_ALERT,
    ];

    protected $fillable = [
        'student_id',
        'body',
        'type',
        'color',
        'is_active',
        'audience_roles',
        'audience_user_ids',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'audience_roles' => 'array',
            'audience_user_ids' => 'array',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function notifications(): HasMany
    {
        return $this->hasMany(StudentNoteNotification::class);
    }
}
