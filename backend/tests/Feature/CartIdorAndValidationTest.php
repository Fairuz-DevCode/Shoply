<?php

namespace Tests\Feature;

use App\Features\Auth\User;
use App\Features\Cart\Cart;
use App\Features\Cart\CartItem;
use App\Features\Cart\CartResource;
use App\Features\Product\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CartIdorAndValidationTest extends TestCase
{
    use RefreshDatabase;

    private function createProduct(array $overrides = []): Product
    {
        return Product::create(array_merge([
            'name' => 'Camping Chair',
            'category' => 'Outdoor',
            'price' => 150000,
            'image_url' => 'https://example.com/chair.jpg',
        ], $overrides));
    }

    public function test_user_cannot_update_or_delete_another_users_cart_item(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();
        $product = $this->createProduct();

        $cartB = Cart::create(['user_id' => $userB->id]);
        $itemB = $cartB->items()->create([
            'product_id' => $product->id,
            'quantity' => 2,
        ]);

        Sanctum::actingAs($userA);

        // Attempt by cart_item id
        $this->putJson("/api/cart/items/{$itemB->id}", ['quantity' => 5])
            ->assertStatus(404)
            ->assertJson(['success' => false]);

        $this->deleteJson("/api/cart/items/{$itemB->id}")
            ->assertStatus(404)
            ->assertJson(['success' => false]);

        // Attempt by product_id (previously exploitable via orWhere)
        $this->putJson("/api/cart/items/{$product->id}", ['quantity' => 5])
            ->assertStatus(404);

        $this->deleteJson("/api/cart/items/{$product->id}")
            ->assertStatus(404);

        // User B's item remains untouched
        $this->assertDatabaseHas('cart_items', [
            'id' => $itemB->id,
            'quantity' => 2,
        ]);
    }

    public function test_cart_resource_is_null_safe_when_product_is_missing(): void
    {
        $user = User::factory()->create();
        $cart = Cart::create(['user_id' => $user->id]);

        $orphanItem = new CartItem([
            'cart_id' => $cart->id,
            'product_id' => 99999,
            'quantity' => 3,
        ]);
        $orphanItem->setRelation('product', null);
        $cart->setRelation('items', collect([$orphanItem]));

        $resolved = (new CartResource($cart))->resolve();

        $this->assertSame(3, $resolved['total_items']);
        $this->assertSame(0.0, $resolved['total_price']);
    }

    public function test_cart_rejects_quantity_less_than_one(): void
    {
        $user = User::factory()->create();
        $product = $this->createProduct();
        $cart = Cart::create(['user_id' => $user->id]);
        $item = $cart->items()->create([
            'product_id' => $product->id,
            'quantity' => 1,
        ]);

        Sanctum::actingAs($user);

        $this->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 0,
        ])->assertStatus(422);

        $this->putJson("/api/cart/items/{$item->id}", [
            'quantity' => 0,
        ])->assertStatus(422);
    }
}
