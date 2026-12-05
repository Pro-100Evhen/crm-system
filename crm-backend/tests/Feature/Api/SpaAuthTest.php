<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SpaAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_spa_login_establishes_session_for_api_user_endpoint(): void
    {
        $user = User::factory()->create([
            'email' => 'spa-auth@example.com',
            'password' => bcrypt('password'),
        ]);

        $this->get('/sanctum/csrf-cookie')->assertNoContent();

        $this->post('/login', [
            'email' => 'spa-auth@example.com',
            'password' => 'password',
        ])->assertNoContent();

        $this->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.email', $user->email);
    }

    public function test_api_user_returns_unauthorized_without_session(): void
    {
        $this->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('status', 'unauthorized')
            ->assertJsonPath('data', null);
    }
}
