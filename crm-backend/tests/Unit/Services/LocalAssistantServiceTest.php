<?php

namespace Tests\Unit\Services;

use App\Services\LocalAssistantService;
use Tests\TestCase;

class LocalAssistantServiceTest extends TestCase
{
    public function test_replies_about_colleague_messaging(): void
    {
        $service = new LocalAssistantService;

        $reply = $service->chat('Як написати колезі?', [
            'roles' => ['admin'],
            'pathname' => '/admin/dashboard',
            'locale' => 'uk',
            'user_name' => 'Admin',
        ]);

        $this->assertStringContainsString('/communication/chats', $reply);
        $this->assertStringContainsString('/communication/friends', $reply);
    }

    public function test_replies_about_teacher_schedule(): void
    {
        $service = new LocalAssistantService;

        $reply = $service->chat('Де розклад?', [
            'roles' => ['teacher'],
            'pathname' => '/teacher',
            'locale' => 'uk',
            'user_name' => 'Teacher',
        ]);

        $this->assertStringContainsString('/teacher/schedule', $reply);
    }
}
