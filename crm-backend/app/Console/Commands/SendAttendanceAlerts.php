<?php

namespace App\Console\Commands;

use App\Services\AttendanceAlertRecipientResolver;
use App\Services\AttendanceAlertScheduleService;
use App\Services\AttendanceAnalysisService;
use App\Services\TelegramBotService;
use Illuminate\Console\Command;

class SendAttendanceAlerts extends Command
{
    protected $signature = 'attendance:send-alerts
                            {--dry-run : Показати повідомлення без відправки в Telegram}
                            {--force : Ігнорувати розклад (30 хв після останнього уроку) та прапорець «вже надіслано»}';

    protected $description = 'Аналіз відвідуваності та відправка сповіщень у Telegram';

    public function handle(
        AttendanceAnalysisService $analysis,
        TelegramBotService $telegram,
        AttendanceAlertRecipientResolver $recipients,
        AttendanceAlertScheduleService $schedule,
    ): int {
        $dryRun = (bool) $this->option('dry-run');
        $force = (bool) $this->option('force');

        if (! $force && ! $dryRun && ! $schedule->shouldRunNow()) {
            $state = $schedule->debugState();
            $this->warn('Ще не час для розсилки (очікується після останнього уроку дня + '
                .config('attendance.delay_after_last_lesson_minutes', 30).' хв).');
            $this->line('  Останній урок сьогодні: '.($state['last_lesson_end'] ?? 'немає'));
            $this->line('  Запуск о: '.($state['run_at'] ?? '—'));
            $this->line('  Вже надіслано сьогодні: '.($state['already_sent'] ? 'так' : 'ні'));
            $this->comment('Використайте --force для ручного запуску або attendance:dispatch-if-due через scheduler.');

            return self::SUCCESS;
        }

        if (! $dryRun && ! $telegram->isConfigured()) {
            $this->error('Telegram не налаштовано. Додайте TELEGRAM_BOT_TOKEN та TELEGRAM_CHAT_ID у .env.');

            return self::FAILURE;
        }

        $alerts = $analysis->getDeduplicatedAlerts();
        $messagesByChat = $this->buildMessagesByChat($alerts, $recipients);

        if ($messagesByChat === []) {
            $this->info('Сповіщень для відправки немає.');
            if (! $dryRun && ($force || $schedule->shouldRunNow())) {
                $schedule->markSentForDate();
            }

            return self::SUCCESS;
        }

        $totalSent = 0;

        foreach ($messagesByChat as $chatId => $messages) {
            if (! $dryRun && ! $telegram->isConfigured($chatId)) {
                $this->error("Telegram не налаштовано для chat_id: {$chatId}");

                return self::FAILURE;
            }

            foreach ($messages as $message) {
                if ($dryRun) {
                    $this->line("[chat: {$chatId}]");
                    $this->line($message);
                    $this->newLine();

                    continue;
                }

                $telegram->sendMessage($message, $chatId);
                $this->info("Надіслано [{$chatId}]: {$message}");
                $totalSent++;
            }
        }

        if (! $dryRun) {
            $schedule->markSentForDate();
        }

        $this->info('Готово. Повідомлень: '.$totalSent.($dryRun ? ' (dry-run)' : ''));

        return self::SUCCESS;
    }

    /**
     * @param  array{
     *     absent: list<array<string, mixed>>,
     *     late_today: list<array<string, mixed>>,
     *     consecutive_late: list<array<string, mixed>>,
     *     systematic_late: list<array<string, mixed>>,
     * }  $alerts
     * @return array<string, list<string>>
     */
    private function buildMessagesByChat(array $alerts, AttendanceAlertRecipientResolver $recipients): array
    {
        $messagesByChat = [];

        $append = function (array $alert, string $message) use ($recipients, &$messagesByChat): void {
            $chatId = $recipients->resolveChatIdForAlert($alert);
            if ($chatId === null) {
                return;
            }
            $messagesByChat[$chatId] ??= [];
            $messagesByChat[$chatId][] = $message;
        };

        foreach ($alerts['absent'] as $alert) {
            $append($alert, $this->formatConsecutiveAbsentMessage($alert));
        }

        foreach ($alerts['late_today'] as $alert) {
            $append($alert, $this->formatTodayLateMessage($alert));
        }

        foreach ($alerts['consecutive_late'] as $alert) {
            $append($alert, $this->formatConsecutiveLateMessage($alert));
        }

        foreach ($alerts['systematic_late'] as $alert) {
            $append($alert, $this->formatSystematicLateMessage($alert));
        }

        return $messagesByChat;
    }

    /**
     * @param  array{student_name: string, group_name: string}  $alert
     */
    private function formatConsecutiveAbsentMessage(array $alert): string
    {
        return '🔴 Пропуски (2 поспіль) '
            ."\nСтудент: {$alert['student_name']}"
            ."\nГрупа: {$alert['group_name']}"
            ."\nСтатус: Не з'являвся на останніх 2-х заняттях. Необхідно зв'язатися.";
    }

    /**
     * @param  array{student_name: string, group_name: string}  $alert
     */
    private function formatTodayLateMessage(array $alert): string
    {
        return '🟡 Запізнення '
            ."\nСтудент: {$alert['student_name']}"
            ."\nГрупа: {$alert['group_name']}"
            ."\nСтатус: Студент запізнився на сьогоднішнє заняття.";
    }

    /**
     * @param  array{
     *     student_name: string,
     *     group_name: string,
     *     consecutive_count: int,
     * }  $alert
     */
    private function formatConsecutiveLateMessage(array $alert): string
    {
        $count = (int) ($alert['consecutive_count'] ?? 2);

        return '🟡 Запізнення '
            ."\nСтудент: {$alert['student_name']}"
            ."\nГрупа: {$alert['group_name']}"
            ."\nСтатус: Запізнення {$count} рази поспіль на останніх заняттях.";
    }

    /**
     * @param  array{
     *     student_name: string,
     *     group_name: string,
     *     late_count: int,
     *     period_days: int,
     * }  $alert
     */
    private function formatSystematicLateMessage(array $alert): string
    {
        return '🟡 Запізнення '
            ."\nСтудент: {$alert['student_name']}"
            ."\nГрупа: {$alert['group_name']}"
            ."\nСтатус: Систематичні запізнення ({$alert['late_count']} разів за останні {$alert['period_days']} днів).";
    }
}
