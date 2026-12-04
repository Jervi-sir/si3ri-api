<?php

return [
    'gold_api' => [
        'url' => env('GOLD_API_URL', 'https://api.gold-api.com/price/XAU/USD'),
        'history_url' => env('GOLD_API_HISTORY_URL', 'https://api.gold-api.com/history'),
        'api_key' => env('GOLD_API_KEY', ''),
        'poll_interval_seconds' => max(30, (int) env('GOLD_API_POLL_INTERVAL_SECONDS', 300)),
        'staleness_threshold_seconds' => (int) env('GOLD_API_STALENESS_THRESHOLD_SECONDS', 600),
    ],

    'sofizpay' => [
        'environment' => env('SOFIZPAY_ENVIRONMENT', 'sandbox'),
        'base_url' => env('SOFIZPAY_BASE_URL', 'https://sofizpay.com'),
        'account' => env('SOFIZPAY_ACCOUNT', ''),
        'public_key' => env('SOFIZPAY_PUBLIC_KEY', ''),
        'webhook_url' => env('SOFIZPAY_WEBHOOK_URL'),
        'allowed_hosts' => [
            'sofizpay.com',
            'www.sofizpay.com',
            'sandbox.sofizpay.com',
            'cib.satim.dz',
            'test.satim.dz',
            'epay.satim.dz',
        ],
    ],
];
