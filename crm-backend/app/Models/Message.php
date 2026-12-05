<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class Message extends Model
{
    public const TYPE_TEXT = 'text';

    public const TYPE_FILE = 'file';

    public const TYPE_VIDEO = 'video';

    public const DELETE_FOR_EVERYONE = 'for_everyone';

    public const DELETE_FOR_ME = 'for_me';

    /** Максимальная длина тела сообщения (синхронизировано с StoreMessageRequest). */
    public const MAX_BODY_LENGTH = 10_000;

    protected $fillable = [
        'chat_id',
        'user_id',
        'parent_id',
        'forwarded_from_user_id',
        'message',
        'type',
        'file_path',
        'file_name',
        'mime_type',
    ];

    protected function casts(): array
    {
        return [
            'type' => 'string',
        ];
    }

    public function chat(): BelongsTo
    {
        return $this->belongsTo(Chat::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function forwardedFromUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'forwarded_from_user_id');
    }

    public function replies(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    public function reactions(): HasMany
    {
        return $this->hasMany(MessageReaction::class);
    }

    public function hiddenForUsers(): HasMany
    {
        return $this->hasMany(MessageUserDeleted::class);
    }

    public function scopeWithAuthor(Builder $query): Builder
    {
        return $query->with([
            'user:id,name,email',
            'parent' => fn ($q) => $q->with('user:id,name,email'),
            'forwardedFromUser:id,name,email',
        ]);
    }

    public function scopeLatestFirst(Builder $query): Builder
    {
        return $query
            ->orderByDesc('created_at')
            ->orderByDesc('id');
    }

    public function scopeForChat(Builder $query, int $chatId): Builder
    {
        return $query->where('chat_id', $chatId);
    }

    /**
     * Повідомлення, видимі користувачу з урахуванням pivot: visible_since, history_cleared_at, left_at.
     *
     * @param  \stdClass  $pivot  Рядок chat_user (visible_since, history_cleared_at, left_at, created_at).
     */
    public function scopeVisibleToUser(Builder $query, User $user, \stdClass $pivot): Builder
    {
        $visibleSince = $pivot->visible_since !== null && $pivot->visible_since !== ''
            ? Carbon::parse($pivot->visible_since)
            : Carbon::parse($pivot->created_at);

        $query->where('messages.created_at', '>=', $visibleSince);

        if ($pivot->history_cleared_at !== null && $pivot->history_cleared_at !== '') {
            $query->where('messages.created_at', '>', Carbon::parse($pivot->history_cleared_at));
        }

        if ($pivot->left_at !== null && $pivot->left_at !== '') {
            $query->where('messages.created_at', '<=', Carbon::parse($pivot->left_at));
        }

        return $query->whereNotExists(function ($sub) use ($user) {
            $sub->selectRaw('1')
                ->from('message_user_deleted as mud')
                ->whereColumn('mud.message_id', 'messages.id')
                ->where('mud.user_id', $user->id);
        });
    }
}
