<?php

namespace App\Features\Wishlist;

use App\Features\Product\ProductResource;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WishlistController extends Controller
{
    /**
     * Get authenticated user's wishlisted products.
     */
    public function index(Request $request): JsonResponse
    {
        $products = Wishlist::where('user_id', $request->user()->id)
            ->with('product')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get()
            ->pluck('product')
            ->filter()
            ->values();

        return $this->sendResponse(
            ProductResource::collection($products)->resolve(),
            'Wishlist fetched successfully'
        );
    }

    /**
     * Toggle a product in the authenticated user's wishlist.
     */
    public function toggle(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => 'required|integer|exists:products,id',
        ]);

        $userId = $request->user()->id;
        $productId = (int) $validated['product_id'];

        $existing = Wishlist::where('user_id', $userId)
            ->where('product_id', $productId)
            ->first();

        if ($existing) {
            $existing->delete();

            return $this->sendResponse([
                'product_id' => (string) $productId,
                'wishlisted' => false,
            ], 'Product removed from wishlist');
        }

        Wishlist::create([
            'user_id' => $userId,
            'product_id' => $productId,
        ]);

        return $this->sendResponse([
            'product_id' => (string) $productId,
            'wishlisted' => true,
        ], 'Product added to wishlist');
    }
}
