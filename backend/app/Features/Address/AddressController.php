<?php

namespace App\Features\Address;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AddressController extends Controller
{
    /**
     * List authenticated user's shipping addresses (default first).
     */
    public function index(Request $request): JsonResponse
    {
        $addresses = UserAddress::where('user_id', $request->user()->id)
            ->orderByDesc('is_default')
            ->orderByDesc('id')
            ->get();

        return $this->sendResponse(
            UserAddressResource::collection($addresses)->resolve(),
            'Addresses fetched successfully'
        );
    }

    /**
     * Store a new shipping address for authenticated user.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'label' => 'required|string|max:100',
            'recipient_name' => 'required|string|max:255',
            'phone' => 'required|string|max:30',
            'address_line' => 'required|string|max:1000',
            'city' => 'required|string|max:100',
            'postal_code' => 'required|string|max:20',
            'is_default' => 'sometimes|boolean',
        ]);

        $userId = $request->user()->id;

        $address = DB::transaction(function () use ($validated, $userId) {
            $hasExisting = UserAddress::where('user_id', $userId)->exists();
            $shouldBeDefault = ! $hasExisting || (bool) ($validated['is_default'] ?? false);

            if ($shouldBeDefault) {
                UserAddress::where('user_id', $userId)
                    ->where('is_default', true)
                    ->update(['is_default' => false]);
            }

            return UserAddress::create([
                'user_id' => $userId,
                'label' => $validated['label'],
                'recipient_name' => $validated['recipient_name'],
                'phone' => $validated['phone'],
                'address_line' => $validated['address_line'],
                'city' => $validated['city'],
                'postal_code' => $validated['postal_code'],
                'is_default' => $shouldBeDefault,
            ]);
        });

        return $this->sendResponse(
            (new UserAddressResource($address))->resolve(),
            'Address created successfully',
            201
        );
    }

    /**
     * Update an existing shipping address owned by authenticated user.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $userId = $request->user()->id;

        $address = UserAddress::where('user_id', $userId)
            ->where('id', $id)
            ->first();

        if (! $address) {
            return $this->sendError('Address not found', 404);
        }

        $validated = $request->validate([
            'label' => 'sometimes|required|string|max:100',
            'recipient_name' => 'sometimes|required|string|max:255',
            'phone' => 'sometimes|required|string|max:30',
            'address_line' => 'sometimes|required|string|max:1000',
            'city' => 'sometimes|required|string|max:100',
            'postal_code' => 'sometimes|required|string|max:20',
            'is_default' => 'sometimes|boolean',
        ]);

        $address = DB::transaction(function () use ($address, $validated, $userId) {
            if (($validated['is_default'] ?? false) === true) {
                UserAddress::where('user_id', $userId)
                    ->where('id', '!=', $address->id)
                    ->where('is_default', true)
                    ->update(['is_default' => false]);
            }

            $address->fill($validated);
            $address->save();

            return $address->fresh();
        });

        return $this->sendResponse(
            (new UserAddressResource($address))->resolve(),
            'Address updated successfully'
        );
    }

    /**
     * Delete a shipping address owned by authenticated user.
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $userId = $request->user()->id;

        $address = UserAddress::where('user_id', $userId)
            ->where('id', $id)
            ->first();

        if (! $address) {
            return $this->sendError('Address not found', 404);
        }

        DB::transaction(function () use ($address, $userId) {
            $wasDefault = (bool) $address->is_default;
            $address->delete();

            if ($wasDefault) {
                $replacement = UserAddress::where('user_id', $userId)
                    ->orderByDesc('created_at')
                    ->orderByDesc('id')
                    ->first();

                if ($replacement) {
                    $replacement->update(['is_default' => true]);
                }
            }
        });

        return $this->sendResponse(null, 'Address deleted successfully');
    }
}
