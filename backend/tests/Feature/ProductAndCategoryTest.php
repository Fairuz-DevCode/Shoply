<?php

namespace Tests\Feature;

use App\Features\Auth\User;
use App\Features\Product\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProductAndCategoryTest extends TestCase
{
    use RefreshDatabase;

    private function createProduct(array $overrides = []): Product
    {
        return Product::create(array_merge([
            'name' => 'Default Product',
            'category' => 'Outdoor',
            'price' => 100000,
            'rating' => 4.5,
            'image_url' => 'https://example.com/product.jpg',
            'description' => 'A great product',
            'is_popular' => false,
            'stock' => 10,
            'specs' => ['brand' => 'Shoply'],
        ], $overrides));
    }

    public function test_categories_and_products_filter_search_and_sort(): void
    {
        $this->createProduct([
            'name' => 'Alpha Camping Chair',
            'category' => 'Outdoor',
            'price' => 90000,
            'rating' => 4.9,
        ]);
        $this->createProduct([
            'name' => 'Beta Smart Watch',
            'category' => 'Electronics',
            'price' => 250000,
            'rating' => 4.4,
        ]);

        // Categories
        $this->getJson('/api/categories')
            ->assertStatus(200)
            ->assertJson(['success' => true])
            ->assertJsonCount(2, 'data');

        // Case-insensitive search
        $this->getJson('/api/products?search=camping')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Alpha Camping Chair');

        // Case-insensitive category filter
        $this->getJson('/api/products?category=electronics')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Beta Smart Watch');

        // Sort price_desc
        $this->getJson('/api/products?sort=price_desc')
            ->assertStatus(200)
            ->assertJsonPath('data.0.name', 'Beta Smart Watch');
    }

    public function test_product_crud_enforces_401_403_and_allows_admin(): void
    {
        $payload = [
            'name' => 'Admin Tent',
            'category' => 'Outdoor',
            'price' => 300000,
            'image_url' => 'https://example.com/tent.jpg',
            'stock' => 15,
        ];

        // Unauthenticated -> 401
        $this->postJson('/api/products', $payload)->assertStatus(401);

        // Customer -> 403
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        Sanctum::actingAs($customer);
        $this->postJson('/api/products', $payload)->assertStatus(403);

        // Admin -> 201 / 200
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $created = $this->postJson('/api/products', $payload)
            ->assertStatus(201)
            ->assertJson(['success' => true]);

        $id = $created->json('data.id');

        $this->putJson("/api/products/{$id}", ['name' => 'Admin Tent Pro'])
            ->assertStatus(200)
            ->assertJsonPath('data.name', 'Admin Tent Pro');

        $this->deleteJson("/api/products/{$id}")
            ->assertStatus(200)
            ->assertJson(['success' => true]);
    }
}
