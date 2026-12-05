<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class TelegramBotService
{
    public function isConfigured(?string $chatId = null): bool
    {
        return (bool) config('services.telegram.bot_token')
            && (bool) ($chatId ?? config('services.telegram.chat_id'));
    }

    public function sendMessage(string $text, ?string $chatId = null): void
    {
        $token = config('services.telegram.bot_token');
        $chatId ??= config('services.telegram.chat_id');

        if (! $token || ! $chatId) {
            throw new RuntimeException('Telegram bot is not configured (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID).');
        }

        $response = Http::timeout(15)->post(
            "https://api.telegram.org/bot{$token}/sendMessage",
            [
                'chat_id' => $chatId,
                'text' => $text,
            ],
        );

        if (! $response->successful()) {
            Log::error('Telegram sendMessage failed', [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            throw new RuntimeException('Failed to send Telegram message.');
        }
    }
}
