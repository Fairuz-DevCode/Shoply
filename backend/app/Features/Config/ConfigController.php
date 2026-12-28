<?php

namespace App\Features\Config;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

class ConfigController extends Controller
{
    private const SHIPPING_FEE_STANDARD = 12000;

    /**
     * Return public non-sensitive application configuration and Level 1 feature flags.
     */
    public function show(): JsonResponse
    {
        return $this->sendResponse([
            'features' => [
                'wishlist' => featureEnabled('wishlist', true),
                'cod_payment' => featureEnabled('cod_payment', true),
                'ewallet_payment' => featureEnabled('ewallet_payment', true),
                'promo_banner' => featureEnabled('promo_banner', true),
            ],
            'shipping_fee_standard' => self::SHIPPING_FEE_STANDARD,
            'currency' => 'IDR',
        ], 'Public configuration fetched successfully');
    }
}
