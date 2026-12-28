<?php

namespace App\Features\Cart;

use App\Features\Product\Product;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CartController extends Controller
{
    /**
     * Get current user's cart.
     */
    public function index(Request $request): JsonResponse
    {
        $cart = Cart::with('items.product')
            ->firstOrCreate(['user_id' => $request->user()->id]);

        return $this->sendResponse(new CartResource($cart), 'Cart fetched successfully');
    }

    /**
     * Add item to cart.
     */
    public function addItem(Request $request): JsonResponse
    {
        // Normalize product_id if given as string like "prod_1"
        $productId = $request->input('product_id');
        if (is_string($productId) && str_starts_with($productId, 'prod_')) {
            $productId = (int) str_replace('prod_', '', $productId);
            $request->merge(['product_id' => $productId]);
        }

        $validated = $request->validate([
            'product_id' => 'required|exists:products,id',
            'quantity' => 'required|integer|min:1',
        ]);

        $product = Product::findOrFail($validated['product_id']);
        $cart = Cart::firstOrCreate(['user_id' => $request->user()->id]);
        $item = $cart->items()->where('product_id', $validated['product_id'])->first();

        $newQuantity = ($item ? $item->quantity : 0) + $validated['quantity'];

        if ($product->stock !== null && $newQuantity > $product->stock) {
            return $this->sendError(
                "Requested quantity ({$newQuantity}) exceeds available stock ({$product->stock}).",
                422,
                ['quantity' => ["Requested quantity exceeds available stock ({$product->stock})."]]
            );
        }

        if ($item) {
            $item->update(['quantity' => $newQuantity]);
        } else {
            $cart->items()->create([
                'product_id' => $validated['product_id'],
                'quantity' => $validated['quantity'],
            ]);
        }

        $cart->load('items.product');

        return $this->sendResponse(new CartResource($cart), 'Item added to cart');
    }

    /**
     * Update item quantity in cart.
     */
    public function updateItem(Request $request, int|string $itemId): JsonResponse
    {
        $validated = $request->validate([
            'quantity' => 'required|integer|min:1',
        ]);

        $cart = Cart::firstOrCreate(['user_id' => $request->user()->id]);
        $item = $cart->items()->with('product')->whereKey($itemId)->first();

        if (! $item) {
            return $this->sendError('Cart item not found', 404);
        }

        $product = $item->product;
        if (! $product) {
            return $this->sendError('Product is no longer available', 422);
        }

        if ($product->stock !== null && $validated['quantity'] > $product->stock) {
            return $this->sendError(
                "Requested quantity ({$validated['quantity']}) exceeds available stock ({$product->stock}).",
                422,
                ['quantity' => ["Requested quantity exceeds available stock ({$product->stock})."]]
            );
        }

        $item->update(['quantity' => $validated['quantity']]);
        $cart->load('items.product');

        return $this->sendResponse(new CartResource($cart), 'Cart item updated');
    }

    /**
     * Remove item from cart.
     */
    public function removeItem(Request $request, int|string $itemId): JsonResponse
    {
        $cart = Cart::firstOrCreate(['user_id' => $request->user()->id]);
        $item = $cart->items()->whereKey($itemId)->first();

        if (! $item) {
            return $this->sendError('Cart item not found', 404);
        }

        $item->delete();
        $cart->load('items.product');

        return $this->sendResponse(new CartResource($cart), 'Item removed from cart');
    }

    /**
     * Clear entire cart.
     */
    public function clear(Request $request): JsonResponse
    {
        $cart = Cart::where('user_id', $request->user()->id)->first();

        if ($cart) {
            $cart->items()->delete();
        }

        return $this->sendResponse(null, 'Cart cleared');
    }
}
