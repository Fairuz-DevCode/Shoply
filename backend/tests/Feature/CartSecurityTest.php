<?php

namespace Tests\Feature;

use App\Features\Auth\User;
use App\Features\Cart\Cart;
use App\Features\Cart\CartItem;
use App\Features\Product\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CartSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_cart_add_update_delete_and_stock_validation(): void
    {
        $user = User::factory()->create();
        $product = Product::create([
            'name' => 'Limited Jacket',
            'category' => 'Fashion',
            'price' => 150000,
            'image_url' => 'https://example.com/jacket.jpg',
            'stock' => 3,
        ]);

        Sanctum::actingAs($user);

        // Add exceeding stock -> 422
        $this->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 5,
        ])->assertStatus(422);

        // Add valid quantity -> 200
        $addResponse = $this->postJson('/api/cart/items', [
            'product_id' => $product->id,
            'quantity' => 2,
        ])->assertStatus(200)
            ->assertJson(['success' => true]);

        $itemId = $addResponse->json('data.items.0.id');

        // Update exceeding stock -> 422
        $this->putJson("/api/cart/items/{$itemId}", ['quantity' => 4])
            ->assertStatus(422);

        // Update valid quantity -> 200
        $this->putJson("/api/cart/items/{$itemId}", ['quantity' => 3])
            ->assertStatus(200)
            ->assertJsonPath('data.items.0.quantity', 3);

        // Remove item -> 200
        $this->deleteJson("/api/cart/items/{$itemId}")
            ->assertStatus(200)
            ->assertJsonCount(0, 'data.items');
    }

    public function test_cart_prevents_cross_user_idor_and_is_null_safe(): void
    {
        $owner = User::factory()->create();
        $attacker = User::factory()->create();

        $product = Product::create([
            'name' => 'Secure Bottle',
            'category' => 'Outdoor',
            'price' => 80000,
            'image_url' => 'https://example.com/bottle.jpg',
            'stock' => 10,
        ]);

        $cart = Cart::create(['user_id' => $owner->id]);
        $item = CartItem::create([
            'cart_id' => $cart->id,
            'product_id' => $product->id,
            'quantity' => 1,
        ]);

        // Attacker cannot update or delete owner's cart item
        Sanctum::actingAs($attacker);
        $this->putJson("/api/cart/items/{$item->id}", ['quantity' => 2])->assertStatus(404);
        $this->deleteJson("/api/cart/items/{$item->id}")->assertStatus(404);

        // Null-safe when product row is missing
        DB::statement('PRAGMA foreign_keys = OFF');
        DB::table('products')->where('id', $product->id)->delete();
        DB::statement('PRAGMA foreign_keys = ON');

        Sanctum::actingAs($owner);
        $this->getJson('/api/cart')
            ->assertStatus(200)
            ->assertJson(['success' => true]);
    }
}
