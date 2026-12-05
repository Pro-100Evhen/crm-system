<?php

namespace App\Console\Commands;

use App\Services\TelegramBotService;
use Illuminate\Console\Command;

class TelegramTestCommand extends Command
{
    protected $signature = 'telegram:test
                            {--message= : Текст повідомлення (за замовчуванням — тестовий)}
                            {--dry-run : Показати налаштування без відправки}';

    protected $description = 'Перевірка підключення Telegram (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID)';

    public function handle(TelegramBotService $telegram): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $message = (string) ($this->option('message') ?: '✅ CRM: тест telegram:test ('.now()->format('d.m.Y H:i:s').')');

        $token = config('services.telegram.bot_token');
        $chatId = config('services.telegram.chat_id');

        $this->line('Telegram configuration:');
        $this->table(
            ['Parameter', 'Value'],
            [
                ['TELEGRAM_BOT_TOKEN', $token ? $this->maskSecret($token) : '<not set>'],
                ['TELEGRAM_CHAT_ID', $chatId ?: '<not set>'],
                ['QUEUE_CONNECTION', config('queue.default')],
            ],
        );

        if (! $telegram->isConfigured()) {
            $this->error('Telegram не налаштовано. Додайте TELEGRAM_BOT_TOKEN та TELEGRAM_CHAT_ID у .env.');

            return self::FAILURE;
        }

        if ($dryRun) {
            $this->info('Dry-run: повідомлення не відправлено.');
            $this->line('Текст:');
            $this->line($message);

            return self::SUCCESS;
        }

        try {
            $telegram->sendMessage($message);
        } catch (\Throwable $e) {
            $this->error('Не вдалося відправити: '.$e->getMessage());

            return self::FAILURE;
        }

        $this->info('Повідомлення надіслано в Telegram (chat_id: '.$chatId.').');

        if (config('queue.default') === 'database') {
            $this->comment('Для lesson-сповіщень переконайтесь, що працює queue:work (контейнер queue).');
        }

        return self::SUCCESS;
    }

    private function maskSecret(string $value): string
    {
        $length = strlen($value);
        if ($length <= 8) {
            return str_repeat('*', $length);
        }

        return substr($value, 0, 4).'…'.substr($value, -4);
    }
}
