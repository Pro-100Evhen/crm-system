<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class AdminNote extends Model
{
    use SoftDeletes;

    public const TYPE_REMINDER = 'reminder';

    public const TYPE_INFO = 'info';

    public const TYPE_TASK = 'task';

    public const TYPE_ALERT = 'alert';

    /** @var list<string> */
    public const TYPES = [
        self::TYPE_REMINDER,
        self::TYPE_INFO,
        self::TYPE_TASK,
        self::TYPE_ALERT,
    ];

    protected $fillable = [
        'title',
        'body',
        'type',
        'color',
        'created_by',
        'is_pinned',
        'audience_roles',
        'audience_user_ids',
    ];

    protected function casts(): array
    {
        return [
            'is_pinned' => 'boolean',
            'audience_roles' => 'array',
            'audience_user_ids' => 'array',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function taggedAdmins(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'admin_note_user')->withTimestamps();
    }

    public function notifications(): HasMany
    {
        return $this->hasMany(AdminNoteNotification::class);
    }
}
