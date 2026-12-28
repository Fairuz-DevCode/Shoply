<?php

namespace App\Features\Product;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'name' => $this->name,
            'category' => $this->category,
            'price' => (float) $this->price,
            'old_price' => $this->old_price !== null ? (float) $this->old_price : null,
            'rating' => (float) $this->rating,
            'reviews_count' => (int) $this->reviews_count,
            'image_url' => $this->image_url,
            'badge' => $this->badge,
            'description' => $this->description,
            'is_popular' => (bool) $this->is_popular,
            'stock' => (int) ($this->stock ?? 0),
            'specs' => $this->specs ?? [],
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
