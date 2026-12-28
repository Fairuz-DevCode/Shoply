<?php

namespace Tests\Feature;

use App\Features\Auth\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_login_me_update_profile_and_logout(): void
    {
        // Register
        $registerResponse = $this->postJson('/api/auth/register', [
            'name' => 'Budi Santoso',
            'email' => 'budi@example.com',
            'password' => 'secret123',
        ]);

        $registerResponse->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'token_type' => 'Bearer',
                    'user' => [
                        'name' => 'Budi Santoso',
                        'email' => 'budi@example.com',
                        'role' => User::ROLE_CUSTOMER,
                    ],
                ],
            ]);

        $token = $registerResponse->json('data.access_token');
        $this->assertNotEmpty($token);

        // GET /api/auth/me
        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'user' => [
                        'name' => 'Budi Santoso',
                        'email' => 'budi@example.com',
                        'role' => User::ROLE_CUSTOMER,
                    ],
                ],
            ]);

        // PUT /api/auth/me
        $this->withToken($token)
            ->putJson('/api/auth/me', [
                'name' => 'Budi Updated',
                'phone' => '081234567890',
                'email' => 'budi.updated@example.com',
            ])
            ->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'user' => [
                        'name' => 'Budi Updated',
                        'phone' => '081234567890',
                        'email' => 'budi.updated@example.com',
                    ],
                ],
            ]);

        // Logout
        $this->withToken($token)
            ->postJson('/api/auth/logout')
            ->assertStatus(200)
            ->assertJson(['success' => true]);
    }

    public function test_update_me_rejects_duplicate_email_from_another_user(): void
    {
        User::factory()->create(['email' => 'taken@example.com']);
        $user = User::factory()->create(['email' => 'mine@example.com']);

        Sanctum::actingAs($user);

        $this->putJson('/api/auth/me', [
            'email' => 'taken@example.com',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['email']);

        // Keeping own email succeeds
        $this->putJson('/api/auth/me', [
            'name' => 'Updated Name',
            'email' => 'mine@example.com',
        ])->assertStatus(200)
            ->assertJson(['success' => true]);
    }

    public function test_login_distinguishes_customer_and_admin_roles(): void
    {
        $customer = User::factory()->create([
            'email' => 'cust@example.com',
            'password' => bcrypt('password123'),
            'role' => User::ROLE_CUSTOMER,
        ]);

        $admin = User::factory()->admin()->create([
            'email' => 'admin@example.com',
            'password' => bcrypt('password123'),
        ]);

        $this->postJson('/api/auth/login', [
            'email' => $customer->email,
            'password' => 'password123',
        ])->assertStatus(200)
            ->assertJsonPath('data.user.role', User::ROLE_CUSTOMER);

        $this->postJson('/api/auth/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertStatus(200)
            ->assertJsonPath('data.user.role', User::ROLE_ADMIN);
    }

    public function test_auth_login_is_rate_limited_with_standard_envelope(): void
    {
        $email = 'ratelimit@example.com';
        RateLimiter::clear(strtolower($email).'|127.0.0.1');

        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/auth/login', [
                'email' => $email,
                'password' => 'wrong-password',
            ])->assertStatus(401);
        }

        $this->postJson('/api/auth/login', [
            'email' => $email,
            'password' => 'wrong-password',
        ])->assertStatus(429)
            ->assertJson([
                'success' => false,
                'data' => null,
            ]);
    }
}
