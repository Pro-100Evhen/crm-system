<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class GeminiAssistantService
{
    private const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

    public function isConfigured(): bool
    {
        return (bool) config('services.gemini.api_key');
    }

    /**
     * @param  array<int, array{role: string, content: string}>  $history
     * @param  array{pathname?: string, roles?: array<int, string>, locale?: string, user_name?: string}  $context
     */
    public function chat(string $message, array $history, array $context): string
    {
        $apiKey = config('services.gemini.api_key');

        if (! $apiKey) {
            throw new RuntimeException('Gemini API is not configured (GEMINI_API_KEY).');
        }

        $contents = $this->buildContents($history, $message);
        $systemPrompt = $this->buildSystemPrompt($context);
        $models = $this->resolveModels();

        $lastQuotaError = null;

        foreach ($models as $model) {
            $response = $this->generateContent($apiKey, $model, $systemPrompt, $contents);

            if ($response->successful()) {
                $text = data_get($response->json(), 'candidates.0.content.parts.0.text');

                if (is_string($text) && trim($text) !== '') {
                    return trim($text);
                }

                Log::warning('Gemini returned empty response', [
                    'model' => $model,
                    'body' => $response->json(),
                ]);

                continue;
            }

            $body = $response->json();
            $statusMessage = is_array($body) ? (string) data_get($body, 'error.message', '') : $response->body();

            Log::error('Gemini generateContent failed', [
                'model' => $model,
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            if ($this->isQuotaError($response->status(), $statusMessage)) {
                $lastQuotaError = $statusMessage;

                continue;
            }

            throw new RuntimeException('Failed to get response from AI assistant.');
        }

        if ($lastQuotaError !== null) {
            throw new RuntimeException(
                'GEMINI_QUOTA: Досягнуто ліміт безкоштовного Gemini API. '
                .'Зачекайте ~1 хв або вкажіть іншу модель у GEMINI_MODEL (наприклад gemini-2.0-flash-lite).',
            );
        }

        throw new RuntimeException('AI assistant returned an empty response.');
    }

    /**
     * @return list<string>
     */
    private function resolveModels(): array
    {
        $primary = (string) config('services.gemini.model', 'gemini-2.0-flash-lite');
        $fallbacks = config('services.gemini.fallback_models', [
            'gemini-2.0-flash-lite',
            'gemini-1.5-flash',
        ]);

        if (! is_array($fallbacks)) {
            $fallbacks = [];
        }

        return array_values(array_unique(array_filter([$primary, ...$fallbacks])));
    }

    /**
     * @param  array<int, array{role: string, parts: array<int, array{text: string}>}>  $contents
     */
    private function generateContent(
        string $apiKey,
        string $model,
        string $systemPrompt,
        array $contents,
    ) {
        return Http::timeout(45)
            ->withHeaders(['x-goog-api-key' => $apiKey])
            ->post(
                self::API_BASE."/models/{$model}:generateContent",
                [
                    'system_instruction' => [
                        'parts' => [['text' => $systemPrompt]],
                    ],
                    'contents' => $contents,
                    'generationConfig' => [
                        'temperature' => 0.2,
                        'maxOutputTokens' => 768,
                    ],
                ],
            );
    }

    private function isQuotaError(int $status, string $message): bool
    {
        if ($status === 429) {
            return true;
        }

        return str_contains($message, 'RESOURCE_EXHAUSTED')
            || str_contains($message, 'quota')
            || str_contains($message, 'Quota exceeded');
    }

    /**
     * @param  array<int, array{role: string, content: string}>  $history
     * @return array<int, array{role: string, parts: array<int, array{text: string}>}>
     */
    private function buildContents(array $history, string $message): array
    {
        $contents = [];

        foreach ($history as $entry) {
            $role = $entry['role'] === 'assistant' ? 'model' : 'user';
            $contents[] = [
                'role' => $role,
                'parts' => [['text' => $this->sanitizeHistoryContent($entry['content'])]],
            ];
        }

        $contents[] = [
            'role' => 'user',
            'parts' => [['text' => $message]],
        ];

        return $contents;
    }

    private function sanitizeHistoryContent(string $content): string
    {
        $max = (int) config('assistant.max_reply_length', 2000);

        return mb_substr(trim($content), 0, $max);
    }

    /**
     * @param  array{pathname?: string, roles?: array<int, string>, locale?: string, user_name?: string}  $context
     */
    private function buildSystemPrompt(array $context): string
    {
        $base = (string) config('assistant.system_prompt');

        $lines = [
            $base,
            '',
            'Контекст поточного сеансу:',
            '- Ім\'я користувача: '.($context['user_name'] ?? 'невідомо'),
            '- Ролі: '.implode(', ', $context['roles'] ?? []),
            '- Поточна сторінка: '.($context['pathname'] ?? '/'),
            '- Мова інтерфейсу (locale): '.($context['locale'] ?? 'uk'),
        ];

        return implode("\n", $lines);
    }
}
