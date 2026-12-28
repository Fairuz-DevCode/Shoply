<?php

namespace Tests\Feature;

use App\Features\Auth\User;
use App\Features\Product\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SecurityRoutesAndEnvelopeTest extends TestCase
{
    use RefreshDatabase;

    private function productPayload(): array
    {
        return [
            'name' => 'Test Tent',
            'category' => 'Outdoor',
            'price' => 450000,
            'image_url' => 'https://example.com/tent.jpg',
        ];
    }

    public function test_unauthenticated_requests_to_product_mutations_return_401(): void
    {
        $product = Product::create($this->productPayload());

        $this->postJson('/api/products', $this->productPayload())->assertStatus(401);
        $this->putJson("/api/products/{$product->id}", ['name' => 'Updated'])->assertStatus(401);
        $this->patchJson("/api/products/{$product->id}", ['name' => 'Updated'])->assertStatus(401);
        $this->deleteJson("/api/products/{$product->id}")->assertStatus(401);
    }

    public function test_customer_requests_to_product_mutations_return_403_with_standard_envelope(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $product = Product::create($this->productPayload());

        Sanctum::actingAs($customer);

        $this->postJson('/api/products', $this->productPayload())
            ->assertStatus(403)
            ->assertJsonStructure(['success', 'message', 'errors'])
            ->assertJson(['success' => false]);

        $this->putJson("/api/products/{$product->id}", ['name' => 'Updated'])
            ->assertStatus(403)
            ->assertJson(['success' => false]);

        $this->patchJson("/api/products/{$product->id}", ['name' => 'Updated'])
            ->assertStatus(403)
            ->assertJson(['success' => false]);

        $this->deleteJson("/api/products/{$product->id}")
            ->assertStatus(403)
            ->assertJson(['success' => false]);
    }

    public function test_admin_can_create_update_and_delete_products(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $createResponse = $this->postJson('/api/products', $this->productPayload())
            ->assertStatus(201)
            ->assertJsonStructure(['success', 'message', 'data'])
            ->assertJson(['success' => true]);

        $productId = $createResponse->json('data.id');

        $this->putJson("/api/products/{$productId}", ['name' => 'Updated Tent'])
            ->assertStatus(200)
            ->assertJson(['success' => true]);

        $this->deleteJson("/api/products/{$productId}")
            ->assertStatus(200)
            ->assertJson(['success' => true]);
    }

    public function test_auth_endpoints_return_standard_envelope_and_actual_role(): void
    {
        $registerResponse = $this->postJson('/api/auth/register', [
            'name' => 'New Customer',
            'email' => 'customer@example.com',
            'password' => 'secret123',
        ]);

        $registerResponse->assertStatus(201)
            ->assertJsonStructure([
                'success',
                'message',
                'data' => ['access_token', 'token_type', 'user' => ['id', 'name', 'email', 'role']],
            ])
            ->assertJson([
                'success' => true,
                'data' => [
                    'user' => [
                        'role' => User::ROLE_CUSTOMER,
                    ],
                ],
            ]);

        $admin = User::factory()->admin()->create([
            'email' => 'admin-test@example.com',
            'password' => bcrypt('secret123'),
        ]);

        $loginResponse = $this->postJson('/api/auth/login', [
            'email' => $admin->email,
            'password' => 'secret123',
        ]);

        $loginResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'user' => [
                        'role' => User::ROLE_ADMIN,
                    ],
                ],
            ]);

        $this->postJson('/api/auth/login', [
            'email' => $admin->email,
            'password' => 'wrong-password',
        ])->assertStatus(401)
            ->assertJsonStructure(['success', 'message', 'errors'])
            ->assertJson(['success' => false]);
    }
}
