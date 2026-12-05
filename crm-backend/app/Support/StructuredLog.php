<?php

namespace App\Support;

use Illuminate\Support\Str;

final class StructuredLog
{
    private const SENSITIVE_KEYS = '/password|token|secret|authorization|cookie|xsrf/i';

    public static function enabled(): bool
    {
        return app()->environment('local', 'development', 'testing')
            || (bool) config('app.debug');
    }

    public static function write(string $level, string $name, array $data = []): void
    {
        if (! self::enabled()) {
            return;
        }

        $payload = array_merge([
            'app' => 'crm-backend',
            'env' => app()->environment(),
            'timestamp' => now()->toIso8601String(),
            'uuid' => (string) Str::uuid(),
            'level' => $level,
            'name' => $name,
            'source' => 'backend',
        ], self::redact($data));

        $line = $level.': '.json_encode(
            $payload,
            JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PARTIAL_OUTPUT_ON_ERROR
        );

        file_put_contents('php://stdout', $line.PHP_EOL);
    }

    /**
     * Domain/business event — same format as api request logs, nested under `data`.
     *
     * @param  array<string, mixed>  $data
     */
    public static function domain(string $name, array $data = [], string $level = 'info'): void
    {
        self::write($level, $name, ['data' => $data]);
    }

    private static function redactValue(mixed $value): mixed
    {
        if (! is_array($value)) {
            return $value;
        }

        $redacted = [];
        foreach ($value as $key => $nested) {
            if (is_string($key) && preg_match(self::SENSITIVE_KEYS, $key)) {
                $redacted[$key] = '[REDACTED]';

                continue;
            }

            $redacted[$key] = is_array($nested) ? self::redactValue($nested) : $nested;
        }

        return $redacted;
    }

    private static function redact(array $data): array
    {
        $redacted = self::redactValue($data);

        return is_array($redacted) ? $redacted : $data;
    }
}
