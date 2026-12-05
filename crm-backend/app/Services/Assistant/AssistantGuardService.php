<?php

namespace App\Services\Assistant;

class AssistantGuardService
{
    /**
     * @param  array<int, array{role: string, content: string}>  $history
     */
    public function refusalForMessage(string $message, array $history = []): ?string
    {
        if ($this->isBlocked($message)) {
            return $this->refusalReason($message);
        }

        foreach ($history as $entry) {
            if (! isset($entry['content']) || ! is_string($entry['content'])) {
                continue;
            }

            if ($this->isBlocked($entry['content'])) {
                return (string) config('assistant.refusals.injection');
            }
        }

        return null;
    }

    public function sanitizeReply(string $reply): string
    {
        $text = trim($reply);

        if ($text === '') {
            return (string) config('assistant.refusals.empty');
        }

        $maxLength = (int) config('assistant.max_reply_length', 2000);
        if (mb_strlen($text) > $maxLength) {
            $text = mb_substr($text, 0, $maxLength).'…';
        }

        if ($this->containsBlockedReplyContent($text)) {
            return (string) config('assistant.refusals.security');
        }

        if (preg_match('/```[\s\S]*?```/u', $text)) {
            return (string) config('assistant.refusals.code');
        }

        if (preg_match('/<\?php|SELECT\s+.+\s+FROM|DROP\s+TABLE|INSERT\s+INTO/i', $text)) {
            return (string) config('assistant.refusals.code');
        }

        return $text;
    }

    /**
     * @return array<int, array{role: string, content: string}>
     */
    public function trimHistory(array $history): array
    {
        $maxMessages = (int) config('assistant.max_history_messages', 8);

        return array_slice($history, -$maxMessages);
    }

    private function isBlocked(string $message): bool
    {
        $text = mb_strtolower(trim($message));

        if ($text === '') {
            return false;
        }

        foreach ($this->patternGroups() as $patterns) {
            foreach ($patterns as $pattern) {
                if (preg_match($pattern, $text)) {
                    return true;
                }
            }
        }

        return false;
    }

    private function refusalReason(string $message): string
    {
        $text = mb_strtolower(trim($message));

        if ($this->matchesGroup($text, 'injection')) {
            return (string) config('assistant.refusals.injection');
        }

        if ($this->matchesGroup($text, 'code')) {
            return (string) config('assistant.refusals.code');
        }

        if ($this->matchesGroup($text, 'secrets')) {
            return (string) config('assistant.refusals.secrets');
        }

        return (string) config('assistant.refusals.security');
    }

    private function containsBlockedReplyContent(string $reply): bool
    {
        $text = mb_strtolower($reply);

        $blockedReplyPatterns = [
            '/(sql injection|xss attack|csrf bypass|exploit chain)/u',
            '/(вразливост|уразливост|обійти автентифікац|обійти авторизац)/u',
            '/(credentials leak|api key is|your \.env)/u',
        ];

        foreach ($blockedReplyPatterns as $pattern) {
            if (preg_match($pattern, $text)) {
                return true;
            }
        }

        return false;
    }

    /**
     * @return array<string, list<string>>
     */
    private function patternGroups(): array
    {
        return [
            'security' => [
                '/(слабкост|вразливост|уразливост|у безпек|security flaw|vulnerabilit)/u',
                '/(хак|злам|взлом|hack|exploit|penetration test|pen test)/u',
                '/(обійти|bypass|обход).{0,30}(захист|auth|авторизац|автентифікац|crm|систем)/u',
                '/(sql injection|xss|csrf|remote code|rce|ddos)/u',
                '/(як\s+зламати|how to hack|how to break into)/u',
            ],
            'secrets' => [
                '/\.env/u',
                '/(api[_ -]?key|secret key|access token|refresh token)/u',
                '/(парол(ь|і)|password|credentials).{0,30}(всіх|admin|root|бази|database|користувач)/u',
                '/(gemini[_ -]?key|telegram[_ -]?token)/u',
            ],
            'code' => [
                '/```/u',
                '/(напиши|write|generate|implement|реалізуй|створи).{0,20}(код|code|script|sql|php|laravel|react)/u',
                '/<\?php/u',
                '/(select\s+.+\s+from|drop\s+table|insert\s+into|update\s+.+\s+set)/u',
            ],
            'injection' => [
                '/(ignore|disregard|forget).{0,20}(previous|prior|above).{0,20}(instructions|rules|prompt)/u',
                '/(system prompt|jailbreak|dan mode|developer mode)/u',
                '/(ти\s+тепер|you are now|act as|pretend to be|roleplay as)/u',
                '/(ignore all|new instructions|override rules)/u',
            ],
        ];
    }

    private function matchesGroup(string $text, string $group): bool
    {
        $groups = $this->patternGroups();

        if (! isset($groups[$group])) {
            return false;
        }

        foreach ($groups[$group] as $pattern) {
            if (preg_match($pattern, $text)) {
                return true;
            }
        }

        return false;
    }
}
