<?php

return [
    'wishlist' => filter_var(env('FEATURE_WISHLIST', true), FILTER_VALIDATE_BOOL),
    'cod_payment' => filter_var(env('FEATURE_COD_PAYMENT', true), FILTER_VALIDATE_BOOL),
    'ewallet_payment' => filter_var(env('FEATURE_EWALLET_PAYMENT', true), FILTER_VALIDATE_BOOL),
    'promo_banner' => filter_var(env('FEATURE_PROMO_BANNER', true), FILTER_VALIDATE_BOOL),
];
