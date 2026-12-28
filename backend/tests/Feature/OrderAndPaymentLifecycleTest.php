<?php

namespace Tests\Feature;

use App\Features\Auth\User;
use App\Features\Cart\Cart;
use App\Features\Product\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderAndPaymentLifecycleTest extends TestCase
{
    use RefreshDatabase;

    private function createProduct(int $stock = 5, float $price = 100000): Product
    {
        return Product::create([
            'name' => 'Lifecycle Product',
            'category' => 'Outdoor',
            'price' => $price,
            'image_url' => 'https://example.com/item.jpg',
            'stock' => $stock,
        ]);
    }

    public function test_checkout_pay_ship_and_complete_lifecycle(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $admin = User::factory()->admin()->create();
        $product = $this->createProduct(stock: 5, price: 100000);

        $cart = Cart::create(['user_id' => $customer->id]);
        $cart->items()->create(['product_id' => $product->id, 'quantity' => 2]);

        Sanctum::actingAs($customer);

        // Checkout with manipulated shipping_fee: 0 -> server enforces 12000
        $orderRes = $this->postJson('/api/orders', [
            'shipping_address' => 'Jl. Merdeka No. 1, Jakarta',
            'shipping_fee' => 0,
        ])->assertStatus(201)
            ->assertJsonPath('data.shipping_fee', 12000)
            ->assertJsonPath('data.total_amount', 212000)
            ->assertJsonPath('data.status', 'pending_payment');

        $orderId = $orderRes->json('data.id');
        $this->assertEquals(3, $product->fresh()->stock);

        // Pay -> dikemas, shipped_at must remain null
        $this->postJson("/api/payments/orders/{$orderId}", [
            'payment_method' => 'transfer',
        ])->assertStatus(200)
            ->assertJsonPath('data.order.status', 'dikemas')
            ->assertJsonPath('data.order.shipped_at', null);

        // Customer cannot complete before dikirim -> 422
        $this->postJson("/api/orders/{$orderId}/complete")->assertStatus(422);

        // Customer cannot ship -> 403
        $this->postJson("/api/orders/{$orderId}/ship")->assertStatus(403);

        // Admin ships -> dikirim
        Sanctum::actingAs($admin);
        $this->postJson("/api/orders/{$orderId}/ship")
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'dikirim');

        // Customer completes -> selesai
        Sanctum::actingAs($customer);
        $this->postJson("/api/orders/{$orderId}/complete")
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'selesai');
    }

    public function test_checkout_rollback_on_insufficient_stock_and_cancel_restores_stock(): void
    {
        $customer = User::factory()->create();
        $productA = $this->createProduct(stock: 5, price: 50000);
        $productB = $this->createProduct(stock: 1, price: 75000);

        $cart = Cart::create(['user_id' => $customer->id]);
        $cart->items()->create(['product_id' => $productA->id, 'quantity' => 2]);
        $cart->items()->create(['product_id' => $productB->id, 'quantity' => 3]);

        Sanctum::actingAs($customer);

        // Rollback when productB has insufficient stock
        $this->postJson('/api/orders', [
            'shipping_address' => 'Jl. Sudirman No. 2',
        ])->assertStatus(422);

        // Stock of productA must remain untouched
        $this->assertEquals(5, $productA->fresh()->stock);

        // Remove productB so checkout succeeds, then cancel -> stock restored
        $cart->items()->where('product_id', $productB->id)->delete();

        $orderRes = $this->postJson('/api/orders', [
            'shipping_address' => 'Jl. Sudirman No. 2',
        ])->assertStatus(201);

        $this->assertEquals(3, $productA->fresh()->stock);

        $orderId = $orderRes->json('data.id');
        $this->postJson("/api/orders/{$orderId}/cancel")
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'dibatalkan');

        $this->assertEquals(5, $productA->fresh()->stock);
    }
}
