<?php

use App\Enums\GoldPurity;
use App\Support\GoldMath;

it('computes 24k and karat USD per gram using exact decimal math with HALF_UP', function () {
    // 2650.50 / 31.1034768 = 85.2155537805... -> 85.21555378
    expect(GoldMath::usdPerGram24k('2650.50'))->toBe('85.21555378');

    // 85.21555378 * (18 / 24) = 63.911665335 -> HALF_UP to 8 decimals = 63.91166534
    expect(GoldMath::usdPerGramForPurity('2650.50', GoldPurity::K18))->toBe('63.91166534');

    // 85.21555378 * (21 / 24) = 74.5636095575 -> 74.56360956
    expect(GoldMath::usdPerGramForPurity('2650.50', GoldPurity::K21))->toBe('74.56360956');
});

it('computes automatic store gold price in DZD with percentage and fixed adjustments', function () {
    // 18k USD/g = 63.91166534
    // base_dzd = 63.91166534 * 245.0000 = 15658.35800830
    // with +5% and +250 DZD: 15658.35800830 * 1.05 + 250 = 16691.275908715 -> 16691.28
    $price = GoldMath::automaticStorePriceDzd(
        priceUsdPerOunce: '2650.50',
        purity: GoldPurity::K18,
        usdDzdRate: '245.0000',
        adjustmentPercentage: '5',
        adjustmentAmountDzd: '250',
    );

    expect($price)->toBe('16691.28');
});

it('computes weight-based product price in DZD', function () {
    // (4.25 * 16691.28) + 9500 = 70937.94 + 9500 = 80437.94
    $price = GoldMath::weightBasedProductPriceDzd('4.2500', '16691.28', '9500.00');

    expect($price)->toBe('80437.94');
});

it('converts centimes to DZD accurately', function () {
    expect(GoldMath::centimesToDzd(450000))->toBe('4500.00');
    expect(GoldMath::centimesToDzd('123456'))->toBe('1234.56');
});
