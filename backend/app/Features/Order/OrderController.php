<?php

namespace App\Features\Order;

use App\Features\Cart\Cart;
use App\Features\Product\Product;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    private const SERVER_SHIPPING_FEE = 12000;

    /**
     * List all orders for the authenticated user.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Order::with(['items', 'payment', 'user'])
            ->latest();

        if (! $request->user()->isAdmin()) {
            $query->where('user_id', $request->user()->id);
        }

        // Filter by status tab
        if ($request->has('status') && ! empty($request->status)) {
            $statusMap = [
                'belum_bayar' => Order::STATUS_PENDING_PAYMENT,
                'dikemas' => Order::STATUS_DIKEMAS,
                'dikirim' => Order::STATUS_DIKIRIM,
                'selesai' => Order::STATUS_SELESAI,
                'dibatalkan' => Order::STATUS_DIBATALKAN,
                'pengembalian' => Order::STATUS_PENGEMBALIAN,
            ];
            $status = $statusMap[$request->status] ?? $request->status;
            $query->where('status', $status);
        }

        $orders = $query->get();

        return $this->sendResponse(
            OrderResource::collection($orders),
            'Orders fetched successfully',
            200,
            ['total' => $orders->count()]
        );
    }

    /**
     * Get a specific order detail.
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $query = Order::with(['items.product', 'payment', 'user']);

        if (! $request->user()->isAdmin()) {
            $query->where('user_id', $request->user()->id);
        }

        $order = $query->find($id);

        if (! $order) {
            return $this->sendError('Order not found', 404);
        }

        return $this->sendResponse(new OrderResource($order), 'Order fetched successfully');
    }

    /**
     * Create order from cart items.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'shipping_address' => 'required|string|max:500',
            'notes' => 'nullable|string|max:255',
        ]);

        $userId = $request->user()->id;

        $result = DB::transaction(function () use ($userId, $validated) {
            $cart = Cart::with('items')
                ->where('user_id', $userId)
                ->first();

            if (! $cart || $cart->items->isEmpty()) {
                return ['error' => 'Cart is empty', 'code' => 422];
            }

            $productIds = $cart->items->pluck('product_id')->unique()->values()->all();
            $products = Product::whereIn('id', $productIds)
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $subtotal = 0;
            $shippingFee = self::SERVER_SHIPPING_FEE;
            $orderItems = [];

            foreach ($cart->items as $item) {
                $product = $products->get($item->product_id);

                if (! $product) {
                    return [
                        'error' => "Product #{$item->product_id} is no longer available.",
                        'code' => 422,
                    ];
                }

                if ($product->stock < $item->quantity) {
                    return [
                        'error' => "Insufficient stock for {$product->name}. Available: {$product->stock}, requested: {$item->quantity}.",
                        'code' => 422,
                    ];
                }

                $unitPrice = (float) $product->price;
                $lineTotal = $unitPrice * $item->quantity;
                $subtotal += $lineTotal;

                $orderItems[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'product_image' => $product->image_url,
                    'quantity' => $item->quantity,
                    'unit_price' => $unitPrice,
                    'subtotal' => $lineTotal,
                ];
            }

            $totalAmount = $subtotal + $shippingFee;

            $order = Order::create([
                'user_id' => $userId,
                'order_number' => 'ORD-'.strtoupper(Str::random(8)).'-'.now()->format('YmdHis'),
                'status' => Order::STATUS_PENDING_PAYMENT,
                'subtotal' => $subtotal,
                'shipping_fee' => $shippingFee,
                'total_amount' => $totalAmount,
                'shipping_address' => $validated['shipping_address'],
                'notes' => $validated['notes'] ?? null,
            ]);

            $order->items()->createMany($orderItems);

            foreach ($cart->items as $item) {
                $products->get($item->product_id)->decrement('stock', $item->quantity);
            }

            // Clear the cart after creating the order
            $cart->items()->delete();

            $order->load(['items', 'payment']);

            return ['order' => $order];
        });

        if (isset($result['error'])) {
            return $this->sendError($result['error'], $result['code']);
        }

        return $this->sendResponse(new OrderResource($result['order']), 'Order created successfully', 201);
    }

    /**
     * Cancel an order and restore product stock.
     */
    public function cancel(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $userId = $user->id;
        $isAdmin = $user->isAdmin();

        $result = DB::transaction(function () use ($userId, $isAdmin, $id) {
            $query = Order::with('items')->lockForUpdate();

            if (! $isAdmin) {
                $query->where('user_id', $userId);
            }

            $order = $query->find($id);

            if (! $order) {
                return ['error' => 'Order not found', 'code' => 404];
            }

            if (! in_array($order->status, [Order::STATUS_PENDING_PAYMENT, Order::STATUS_DIKEMAS], true)) {
                return ['error' => 'Order cannot be cancelled at this stage', 'code' => 422];
            }

            $productIds = $order->items->pluck('product_id')->filter()->unique()->values()->all();
            if (! empty($productIds)) {
                $products = Product::whereIn('id', $productIds)
                    ->lockForUpdate()
                    ->get()
                    ->keyBy('id');

                foreach ($order->items as $item) {
                    $product = $products->get($item->product_id);
                    if ($product) {
                        $product->increment('stock', $item->quantity);
                    }
                }
            }

            $order->update([
                'status' => Order::STATUS_DIBATALKAN,
                'cancelled_at' => now(),
            ]);

            return ['order' => $order->fresh(['items', 'payment'])];
        });

        if (isset($result['error'])) {
            return $this->sendError($result['error'], $result['code']);
        }

        return $this->sendResponse(new OrderResource($result['order']), 'Order cancelled successfully');
    }

    /**
     * Mark order as completed (Pesanan Diterima).
     */
    public function complete(Request $request, int $id): JsonResponse
    {
        $order = Order::where('user_id', $request->user()->id)->find($id);

        if (! $order) {
            return $this->sendError('Order not found', 404);
        }

        if ($order->status !== Order::STATUS_DIKIRIM) {
            return $this->sendError('Only shipped orders can be marked as completed', 422);
        }

        $order->update([
            'status' => Order::STATUS_SELESAI,
            'completed_at' => now(),
        ]);

        return $this->sendResponse(new OrderResource($order->fresh(['items', 'payment'])), 'Pesanan berhasil diselesaikan.');
    }

    /**
     * Mark order as shipped (Admin only).
     */
    public function ship(int $id): JsonResponse
    {
        $result = DB::transaction(function () use ($id) {
            $order = Order::lockForUpdate()->find($id);

            if (! $order) {
                return ['error' => 'Order not found', 'code' => 404];
            }

            if ($order->status !== Order::STATUS_DIKEMAS) {
                return ['error' => 'Only packed orders (dikemas) can be shipped', 'code' => 422];
            }

            $order->update([
                'status' => Order::STATUS_DIKIRIM,
                'shipped_at' => now(),
            ]);

            return ['order' => $order->fresh(['items', 'payment'])];
        });

        if (isset($result['error'])) {
            return $this->sendError($result['error'], $result['code']);
        }

        return $this->sendResponse(new OrderResource($result['order']), 'Order shipped successfully');
    }
}
