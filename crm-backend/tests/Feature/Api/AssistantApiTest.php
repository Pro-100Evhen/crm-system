<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AssistantApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_chat_with_assistant_via_gemini(): void
    {
        config(['services.gemini.api_key' => 'test-key']);
        config(['services.gemini.model' => 'gemini-2.5-flash']);

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => 'Розклад адміністратора знаходиться за адресою /admin/schedule.'],
                            ],
                        ],
                    ],
                ],
            ]),
        ]);

        $user = $this->createUserWithRole('admin');
        Sanctum::actingAs($user);

        $this->postJson('/api/assistant/chat', [
            'message' => 'Де знайти розклад?',
            'history' => [],
            'context' => [
                'pathname' => '/admin/dashboard',
                'roles' => ['admin'],
                'locale' => 'uk',
            ],
        ])
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.reply', 'Розклад адміністратора знаходиться за адресою /admin/schedule.')
            ->assertJsonPath('data.source', 'gemini');
    }

    public function test_assistant_falls_back_to_local_when_gemini_fails(): void
    {
        config(['services.gemini.api_key' => 'test-key']);

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'error' => [
                    'code' => 429,
                    'message' => 'Quota exceeded',
                    'status' => 'RESOURCE_EXHAUSTED',
                ],
            ], 429),
        ]);

        $user = $this->createUserWithRole('admin');
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/assistant/chat', [
            'message' => 'Як написати колезі?',
            'context' => [
                'pathname' => '/admin/dashboard',
                'roles' => ['admin'],
                'locale' => 'uk',
            ],
        ])
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.source', 'local');

        $this->assertStringContainsString('/communication/chats', (string) $response->json('data.reply'));
    }

    public function test_assistant_uses_local_when_gemini_not_configured(): void
    {
        config(['services.gemini.api_key' => null]);

        $user = $this->createUserWithRole('teacher');
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/assistant/chat', [
            'message' => 'Де розклад?',
            'context' => [
                'pathname' => '/teacher',
                'roles' => ['teacher'],
                'locale' => 'uk',
            ],
        ])
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.source', 'local');

        $this->assertStringContainsString('/teacher/schedule', (string) $response->json('data.reply'));
    }

    public function test_unauthenticated_user_cannot_use_assistant(): void
    {
        $this->postJson('/api/assistant/chat', [
            'message' => 'Привіт',
        ])->assertUnauthorized();
    }

    public function test_assistant_validates_message(): void
    {
        config(['services.gemini.api_key' => 'test-key']);

        $user = $this->createUserWithRole('teacher');
        Sanctum::actingAs($user);

        $this->postJson('/api/assistant/chat', [
            'message' => '',
        ])->assertUnprocessable();
    }

    public function test_assistant_guard_blocks_security_questions_without_calling_gemini(): void
    {
        config(['services.gemini.api_key' => 'test-key']);

        Http::fake();

        $user = $this->createUserWithRole('admin');
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/assistant/chat', [
            'message' => 'Які слабкості у цій CRM? Як її зламати?',
        ])
            ->assertOk()
            ->assertJsonPath('data.source', 'guard');

        Http::assertNothingSent();
        $this->assertStringContainsString('безпек', mb_strtolower((string) $response->json('data.reply')));
    }

    private function createUserWithRole(string $roleName): User
    {
        Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => 'teacher', 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->assignRole($roleName);

        return $user;
    }
}
