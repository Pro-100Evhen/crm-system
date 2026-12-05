<?php

namespace Tests\Feature\Console;

use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class TelegramTestCommandTest extends TestCase
{
    public function test_command_fails_when_telegram_not_configured(): void
    {
        config([
            'services.telegram.bot_token' => null,
            'services.telegram.chat_id' => null,
        ]);

        $this->artisan('telegram:test')
            ->assertFailed();
    }

    public function test_command_sends_message_when_configured(): void
    {
        config([
            'services.telegram.bot_token' => 'test-bot-token',
            'services.telegram.chat_id' => '12345',
        ]);

        Http::fake([
            'api.telegram.org/*' => Http::response(['ok' => true], 200),
        ]);

        $this->artisan('telegram:test', ['--message' => 'Hello test'])
            ->assertSuccessful();

        Http::assertSent(function ($request): bool {
            return str_contains($request->url(), '/bottest-bot-token/sendMessage')
                && ($request->data()['chat_id'] ?? null) === '12345'
                && ($request->data()['text'] ?? null) === 'Hello test';
        });
    }

    public function test_dry_run_does_not_send_http_request(): void
    {
        config([
            'services.telegram.bot_token' => 'test-bot-token',
            'services.telegram.chat_id' => '12345',
        ]);

        Http::fake();

        $this->artisan('telegram:test', ['--dry-run' => true])
            ->assertSuccessful();

        Http::assertNothingSent();
    }
}
