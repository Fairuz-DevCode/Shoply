<?php

namespace Tests\Feature;

use App\Features\Auth\User;
use App\Features\Cart\Cart;
use App\Features\Order\Order;
use App\Features\Product\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PaymentConsistencyAndShipFlowTest extends TestCase
{
    use RefreshDatabase;

    private function createPendingOrder(User $customer): Order
    {
        $product = Product::create([
            'name' => 'Trail Backpack',
            'category' => 'Outdoor',
            'price' => 250000,
            'image_url' => 'https://example.com/bag.jpg',
            'stock' => 10,
        ]);

        $cart = Cart::firstOrCreate(['user_id' => $customer->id]);
        $cart->items()->create(['product_id' => $product->id, 'quantity' => 1]);

        Sanctum::actingAs($customer);
        $response = $this->postJson('/api/orders', [
            'shipping_address' => 'Jl. Asia Afrika No. 10, Bandung',
        ])->assertStatus(201);

        return Order::findOrFail($response->json('data.id'));
    }

    public function test_full_order_lifecycle_pending_pay_ship_complete(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $admin = User::factory()->admin()->create();
        $order = $this->createPendingOrder($customer);

        // 1. Pay -> dikemas, paid_at set, shipped_at remains null
        Sanctum::actingAs($customer);
        $this->postJson("/api/payments/orders/{$order->id}", [
            'payment_method' => 'transfer',
        ])->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'order' => [
                        'status' => Order::STATUS_DIKEMAS,
                        'shipped_at' => null,
                    ],
                ],
            ]);

        $order->refresh();
        $this->assertSame(Order::STATUS_DIKEMAS, $order->status);
        $this->assertNotNull($order->paid_at);
        $this->assertNull($order->shipped_at);

        // 2. Customer cannot ship order (403)
        $this->postJson("/api/orders/{$order->id}/ship")
            ->assertStatus(403)
            ->assertJson(['success' => false]);

        // 3. Admin ships order -> dikirim, shipped_at set
        Sanctum::actingAs($admin);
        $this->postJson("/api/orders/{$order->id}/ship")
            ->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'status' => Order::STATUS_DIKIRIM,
                ],
            ]);

        $order->refresh();
        $this->assertSame(Order::STATUS_DIKIRIM, $order->status);
        $this->assertNotNull($order->shipped_at);

        // 4. Customer completes order -> selesai
        Sanctum::actingAs($customer);
        $this->postJson("/api/orders/{$order->id}/complete")
            ->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'status' => Order::STATUS_SELESAI,
                ],
            ]);

        $order->refresh();
        $this->assertSame(Order::STATUS_SELESAI, $order->status);
        $this->assertNotNull($order->completed_at);
    }

    public function test_paying_already_paid_or_cancelled_order_returns_422(): void
    {
        $customer = User::factory()->create();
        $order = $this->createPendingOrder($customer);

        Sanctum::actingAs($customer);

        // First payment succeeds
        $this->postJson("/api/payments/orders/{$order->id}", [
            'payment_method' => 'e_wallet',
        ])->assertStatus(200);

        // Second payment is rejected with 422
        $this->postJson("/api/payments/orders/{$order->id}", [
            'payment_method' => 'e_wallet',
        ])->assertStatus(422)
            ->assertJson(['success' => false]);

        // Cancelled order cannot be paid
        $cancelledOrder = $this->createPendingOrder($customer);
        $this->postJson("/api/orders/{$cancelledOrder->id}/cancel")->assertStatus(200);

        $this->postJson("/api/payments/orders/{$cancelledOrder->id}", [
            'payment_method' => 'cod',
        ])->assertStatus(422)
            ->assertJson(['success' => false]);
    }

    public function test_admin_cannot_ship_order_that_is_not_dikemas(): void
    {
        $customer = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $order = $this->createPendingOrder($customer);

        Sanctum::actingAs($admin);

        $this->postJson("/api/orders/{$order->id}/ship")
            ->assertStatus(422)
            ->assertJson(['success' => false]);
    }
}
