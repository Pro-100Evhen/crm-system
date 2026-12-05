<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Assistant\AssistantChatRequest;
use App\Services\Assistant\AssistantGuardService;
use App\Services\GeminiAssistantService;
use App\Services\LocalAssistantService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class AssistantController extends Controller
{
    public function __construct(
        private readonly GeminiAssistantService $gemini,
        private readonly LocalAssistantService $local,
        private readonly AssistantGuardService $guard,
    ) {}

    public function chat(AssistantChatRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $user = $request->user();
        $history = $this->guard->trimHistory($validated['history'] ?? []);

        $refusal = $this->guard->refusalForMessage($validated['message'], $history);
        if ($refusal !== null) {
            Log::info('Assistant guard blocked message', [
                'user_id' => $user->id,
                'pathname' => $validated['context']['pathname'] ?? null,
            ]);

            return $this->successReply($refusal, 'guard');
        }

        $context = array_merge(
            $validated['context'] ?? [],
            ['user_name' => $user->name],
        );

        if (! isset($context['roles']) || $context['roles'] === []) {
            $context['roles'] = $user->roles->pluck('name')->all();
        }

        $reply = null;
        $source = 'local';

        if ($this->gemini->isConfigured()) {
            try {
                $reply = $this->gemini->chat(
                    $validated['message'],
                    $history,
                    $context,
                );
                $reply = $this->guard->sanitizeReply($reply);
                $source = 'gemini';
            } catch (RuntimeException $e) {
                Log::warning('Gemini assistant unavailable, using local fallback', [
                    'error' => $e->getMessage(),
                ]);
            }
        }

        if ($reply === null) {
            $reply = $this->local->chat($validated['message'], $context);
        }

        return $this->successReply($reply, $source);
    }

    private function successReply(string $reply, string $source): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => [
                'reply' => $reply,
                'source' => $source,
            ],
        ]);
    }
}
