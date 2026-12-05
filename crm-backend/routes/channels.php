<?php

use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\DB;

Broadcast::channel('chat.{chatId}', function ($user, int $chatId) {
    return DB::table('chat_user')
        ->where('chat_id', $chatId)
        ->where('user_id', $user->id)
        ->whereNull('left_at')
        ->exists();
});

/** Особисті події (доданий до чату / вигнаний і без pivot). */
Broadcast::channel('user.{userId}', function ($user, int $userId) {
    return (int) $user->id === (int) $userId;
});
