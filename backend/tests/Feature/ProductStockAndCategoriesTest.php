<?php

namespace Tests\Feature;

use App\Features\Auth\User;
use App\Features\Product\Product;
use Database\Seeders\ProductSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProductStockAndCategoriesTest extends TestCase
{
    use RefreshDatabase;

    public function test_categories_endpoint_returns_actual_categories_from_database(): void
    {
        $this->seed(ProductSeeder::class);

        $response = $this->getJson('/api/categories');

        $response->assertStatus(200)
            ->assertJson(['success' => true])
            ->assertJsonCount(3, 'data');

        $names = collect($response->json('data'))->pluck('name')->all();
        $this->assertEqualsCanonicalizing(['Outdoor', 'Electronics', 'Fashion'], $names);
    }

    public function test_product_resource_returns_stock_and_specs_without_duplicate_camel_case_keys(): void
    {
        $this->seed(ProductSeeder::class);

        $response = $this->getJson('/api/products/1');

        $response->assertStatus(200)
            ->assertJson(['success' => true])
            ->assertJsonStructure([
                'success',
                'message',
                'data' => [
                    'id',
                    'name',
                    'category',
                    'price',
                    'old_price',
                    'rating',
                    'reviews_count',
                    'image_url',
                    'badge',
                    'description',
                    'is_popular',
                    'stock',
                    'specs',
                    'created_at',
                    'updated_at',
                ],
            ]);

        $data = $response->json('data');
        $this->assertArrayNotHasKey('oldPrice', $data);
        $this->assertArrayNotHasKey('reviewsCount', $data);
        $this->assertArrayNotHasKey('imageUrl', $data);
        $this->assertArrayNotHasKey('isPopular', $data);
        $this->assertArrayNotHasKey('createdAt', $data);
        $this->assertArrayNotHasKey('updatedAt', $data);
        $this->assertSame(45, $data['stock']);
        $this->assertIsArray($data['specs']);
    }

    public function test_products_filtering_search_and_sorting_work_accurately(): void
    {
        $this->seed(ProductSeeder::class);

        $response = $this->getJson('/api/products?category=Outdoor&sort=price_asc');
        $response->assertStatus(200)->assertJson(['success' => true]);

        $prices = collect($response->json('data'))->pluck('price')->all();
        $sortedPrices = $prices;
        sort($sortedPrices);
        $this->assertSame($sortedPrices, $prices);
        $this->assertNotEmpty($prices);

        $searchResponse = $this->getJson('/api/products?search=Headphone');
        $searchResponse->assertStatus(200)->assertJsonCount(1, 'data');
    }

    public function test_cart_rejects_quantity_exceeding_product_stock(): void
    {
        $user = User::factory()->create();
        $product = Product::create([
            'name' => 'Limited Edition Lamp',
            'category' => 'Outdoor',
            'price' => 120000,
            'image_url' => 'https://example.com/lamp.jpg',
            'stock' => 2,
        ]);

        Sanctum::actingAs($user);

        $this->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 3,
        ])->assertStatus(422)
            ->assertJson(['success' => false]);

        $addRes = $this->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 2,
        ])->assertStatus(200);

        $cartItemId = $addRes->json('data.items.0.id');

        $this->putJson("/api/cart/items/{$cartItemId}", [
            'quantity' => 5,
        ])->assertStatus(422)
            ->assertJson(['success' => false]);
    }
}
