<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Chat extends Model
{
    protected $fillable = [
        'title',
        'topic_slug',
        'topic_type',
        'student_id',
        'is_system',
        'sort_order',
        'is_group',
        'kind',
        'group_id',
        'parent_chat_id',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'is_group' => 'boolean',
            'is_system' => 'boolean',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function parentChat(): BelongsTo
    {
        return $this->belongsTo(Chat::class, 'parent_chat_id');
    }

    public function topics(): HasMany
    {
        return $this->hasMany(Chat::class, 'parent_chat_id')
            ->where('kind', \App\Support\ChatKinds::TOPIC)
            ->orderBy('sort_order')
            ->orderBy('id');
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'chat_user')
            ->withPivot([
                'last_read_at',
                'unread_count',
                'history_cleared_at',
                'left_at',
                'is_owner',
                'role',
                'is_silent',
                'source',
                'muted_until',
                'visible_since',
            ])
            ->withTimestamps();
    }

    /** Учасники, видимі іншим (без тихих спостерігачів). */
    public function visibleUsers(): BelongsToMany
    {
        return $this->users()
            ->wherePivot('is_silent', false)
            ->wherePivotNull('left_at');
    }

    public function isClassChat(): bool
    {
        return $this->kind === \App\Support\ChatKinds::CLASS_ROOM && $this->parent_chat_id === null;
    }

    public function isTopicChat(): bool
    {
        return $this->kind === \App\Support\ChatKinds::TOPIC && $this->parent_chat_id !== null;
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class);
    }

    /**
     * История сообщений с автором (для списков / пагинации).
     */
    public function messagesWithAuthor(): HasMany
    {
        return $this->messages()
            ->withAuthor()
            ->latestFirst();
    }

    public function latestMessage(): HasOne
    {
        return $this->hasOne(Message::class)->latestOfMany();
    }
}
