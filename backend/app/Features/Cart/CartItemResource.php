<?php

namespace App\Features\Cart;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CartItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $product = $this->product;
        $unitPrice = (float) ($product?->price ?? 0);

        return [
            'id' => $this->id,
            'product_id' => (string) $this->product_id,
            'quantity' => $this->quantity,
            'product' => $product ? [
                'id' => (string) $product->id,
                'name' => $product->name,
                'category' => $product->category,
                'price' => $unitPrice,
                'image_url' => $product->image_url,
            ] : null,
            'line_total' => (float) ($unitPrice * $this->quantity),
        ];
    }
}
