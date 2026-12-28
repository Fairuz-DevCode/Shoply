<?php

namespace Tests\Feature;

use App\Features\Auth\User;
use App\Features\Cart\Cart;
use App\Features\Order\Order;
use App\Features\Product\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderTransactionAndLifecycleTest extends TestCase
{
    use RefreshDatabase;

    private function createProduct(array $overrides = []): Product
    {
        return Product::create(array_merge([
            'name' => 'Outdoor Tent',
            'category' => 'Outdoor',
            'price' => 200000,
            'image_url' => 'https://example.com/tent.jpg',
            'stock' => 10,
        ], $overrides));
    }

    public function test_checkout_ignores_client_shipping_fee_and_decrements_stock(): void
    {
        $user = User::factory()->create();
        $product = $this->createProduct(['price' => 100000, 'stock' => 5]);
        $cart = Cart::create(['user_id' => $user->id]);
        $cart->items()->create(['product_id' => $product->id, 'quantity' => 2]);

        Sanctum::actingAs($user);

        $response = $this->postJson('/api/orders', [
            'shipping_address' => 'Jl. Merdeka No. 1, Jakarta',
            'shipping_fee' => 0,
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'subtotal' => 200000,
                    'shipping_fee' => 12000,
                    'total_amount' => 212000,
                    'status' => Order::STATUS_PENDING_PAYMENT,
                ],
            ]);

        $this->assertSame(3, $product->fresh()->stock);
        $this->assertCount(0, $cart->fresh()->items);
    }

    public function test_checkout_rolls_back_when_any_product_has_insufficient_stock(): void
    {
        $user = User::factory()->create();
        $productA = $this->createProduct(['name' => 'Product A', 'stock' => 5]);
        $productB = $this->createProduct(['name' => 'Product B', 'stock' => 1]);

        $cart = Cart::create(['user_id' => $user->id]);
        $cart->items()->create(['product_id' => $productA->id, 'quantity' => 2]);
        $cart->items()->create(['product_id' => $productB->id, 'quantity' => 3]);

        Sanctum::actingAs($user);

        $this->postJson('/api/orders', [
            'shipping_address' => 'Jl. Sudirman No. 2, Jakarta',
        ])->assertStatus(422)
            ->assertJson(['success' => false]);

        $this->assertDatabaseCount('orders', 0);
        $this->assertSame(5, $productA->fresh()->stock);
        $this->assertSame(1, $productB->fresh()->stock);
        $this->assertCount(2, $cart->fresh()->items);
    }

    public function test_complete_rejects_orders_not_in_dikirim_status(): void
    {
        $user = User::factory()->create();
        $order = Order::create([
            'user_id' => $user->id,
            'order_number' => 'ORD-TEST-001',
            'status' => Order::STATUS_PENDING_PAYMENT,
            'subtotal' => 100000,
            'shipping_fee' => 12000,
            'total_amount' => 112000,
            'shipping_address' => 'Jakarta',
        ]);

        Sanctum::actingAs($user);

        $this->postJson("/api/orders/{$order->id}/complete")
            ->assertStatus(422)
            ->assertJson(['success' => false]);

        $order->update(['status' => Order::STATUS_DIBATALKAN]);

        $this->postJson("/api/orders/{$order->id}/complete")
            ->assertStatus(422)
            ->assertJson(['success' => false]);
    }

    public function test_cancel_restores_product_stock_accurately(): void
    {
        $user = User::factory()->create();
        $product = $this->createProduct(['stock' => 10]);
        $cart = Cart::create(['user_id' => $user->id]);
        $cart->items()->create(['product_id' => $product->id, 'quantity' => 4]);

        Sanctum::actingAs($user);

        $orderRes = $this->postJson('/api/orders', [
            'shipping_address' => 'Jl. Thamrin No. 3, Jakarta',
        ])->assertStatus(201);

        $orderId = $orderRes->json('data.id');
        $this->assertSame(6, $product->fresh()->stock);

        $this->postJson("/api/orders/{$orderId}/cancel")
            ->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'status' => Order::STATUS_DIBATALKAN,
                ],
            ]);

        $this->assertSame(10, $product->fresh()->stock);
    }
}
