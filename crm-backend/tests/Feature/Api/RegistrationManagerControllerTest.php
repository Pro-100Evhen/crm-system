<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegistrationManagerControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_search_active_managers(): void
    {
        $manager = User::factory()->create([
            'name' => 'Іван Петренко',
            'status' => User::STATUS_ACTIVE,
        ]);
        $manager->assignRole('manager');

        $response = $this->getJson('/api/register/managers/search?q=Іван');

        $response->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.0.id', $manager->id)
            ->assertJsonPath('data.0.abbreviation', 'ІП');
    }
}
