<?php

namespace Tests\Feature;

use App\Features\Auth\User;
use App\Features\Product\Product;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AddressWishlistAndConfigTest extends TestCase
{
    use RefreshDatabase;

    public function test_address_crud_default_switching_promotion_and_anti_idor(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        Sanctum::actingAs($userA);

        // First address automatically becomes default
        $firstRes = $this->postJson('/api/addresses', [
            'label' => 'Rumah',
            'recipient_name' => 'Andi',
            'phone' => '0811111111',
            'address_line' => 'Jl. Mawar No. 1',
            'city' => 'Jakarta',
            'postal_code' => '10110',
            'is_default' => false,
        ])->assertStatus(201)
            ->assertJsonPath('data.is_default', true);

        $firstId = $firstRes->json('data.id');

        // Second address with is_default=true demotes first address
        $secondRes = $this->postJson('/api/addresses', [
            'label' => 'Kantor',
            'recipient_name' => 'Andi',
            'phone' => '0822222222',
            'address_line' => 'Jl. Thamrin No. 10',
            'city' => 'Jakarta',
            'postal_code' => '10230',
            'is_default' => true,
        ])->assertStatus(201)
            ->assertJsonPath('data.is_default', true);

        $secondId = $secondRes->json('data.id');

        // List returns default first
        $listRes = $this->getJson('/api/addresses')
            ->assertStatus(200)
            ->assertJsonCount(2, 'data');

        $this->assertEquals($secondId, $listRes->json('data.0.id'));
        $this->assertTrue($listRes->json('data.0.is_default'));
        $this->assertFalse($listRes->json('data.1.is_default'));

        // User B cannot update or delete User A's address (anti-IDOR -> 404)
        Sanctum::actingAs($userB);
        $this->putJson("/api/addresses/{$firstId}", ['label' => 'Hacked'])->assertStatus(404);
        $this->deleteJson("/api/addresses/{$firstId}")->assertStatus(404);

        // Deleting default address promotes remaining address to default
        Sanctum::actingAs($userA);
        $this->deleteJson("/api/addresses/{$secondId}")
            ->assertStatus(200)
            ->assertJson(['success' => true]);

        $this->getJson('/api/addresses')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $firstId)
            ->assertJsonPath('data.0.is_default', true);
    }

    public function test_wishlist_toggle_list_and_cascade_delete(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $product = Product::create([
            'name' => 'Wishlist Product',
            'category' => 'Electronics',
            'price' => 199000,
            'image_url' => 'https://example.com/w.jpg',
            'stock' => 10,
        ]);

        Sanctum::actingAs($user);

        // Toggle add
        $this->postJson('/api/wishlist/toggle', ['product_id' => $product->id])
            ->assertStatus(200)
            ->assertJsonPath('data.wishlisted', true);

        // List shows product for owner
        $this->getJson('/api/wishlist')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', (string) $product->id);

        // Other user sees empty wishlist
        Sanctum::actingAs($otherUser);
        $this->getJson('/api/wishlist')
            ->assertStatus(200)
            ->assertJsonCount(0, 'data');

        // Toggle remove
        Sanctum::actingAs($user);
        $this->postJson('/api/wishlist/toggle', ['product_id' => $product->id])
            ->assertStatus(200)
            ->assertJsonPath('data.wishlisted', false);

        $this->getJson('/api/wishlist')
            ->assertStatus(200)
            ->assertJsonCount(0, 'data');

        // Re-add then delete product -> cascade removes wishlist entry
        $this->postJson('/api/wishlist/toggle', ['product_id' => $product->id])->assertStatus(200);
        $product->delete();

        $this->assertDatabaseCount('wishlists', 0);
    }

    public function test_public_config_endpoint_and_feature_enabled_helper(): void
    {
        config()->set('features.promo_banner', false);
        $this->assertFalse(featureEnabled('promo_banner', true));

        $response = $this->getJson('/api/config')
            ->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'features' => [
                        'wishlist' => true,
                        'cod_payment' => true,
                        'ewallet_payment' => true,
                        'promo_banner' => false,
                    ],
                    'shipping_fee_standard' => 12000,
                    'currency' => 'IDR',
                ],
            ]);

        $this->assertArrayNotHasKey('app_key', $response->json('data'));
        $this->assertArrayNotHasKey('db_password', $response->json('data'));
    }

    public function test_cors_preflight_allows_configured_origin_and_rejects_unknown(): void
    {
        config()->set('cors.allowed_origins', ['https://shoply.vercel.app', 'http://localhost:3000']);

        $allowed = $this->call('OPTIONS', '/api/config', [], [], [], [
            'HTTP_ORIGIN' => 'https://shoply.vercel.app',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET',
        ]);
        $this->assertEquals('https://shoply.vercel.app', $allowed->headers->get('Access-Control-Allow-Origin'));

        $blocked = $this->call('OPTIONS', '/api/config', [], [], [], [
            'HTTP_ORIGIN' => 'https://evil.example.com',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET',
        ]);
        $this->assertNull($blocked->headers->get('Access-Control-Allow-Origin'));
    }

    public function test_database_seeder_is_idempotent(): void
    {
        $this->seed(DatabaseSeeder::class);
        $firstCount = Product::count();

        $this->seed(DatabaseSeeder::class);
        $this->assertEquals($firstCount, Product::count());
        $this->assertEquals(2, User::count());
    }
}
