<?php

use App\Enums\GoldDirection;
use App\Enums\GoldOrigin;
use App\Enums\GoldPricingMode;
use App\Enums\GoldPurity;
use App\Enums\PriceChangeSource;
use App\Jobs\RecalculateAutomaticStorePrices;
use App\Jobs\SyncMarketGoldPrice;
use App\Models\GoldPriceSnapshot;
use App\Models\Store;
use App\Models\StoreGoldPrice;
use App\Models\StoreGoldPriceHistory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

uses(RefreshDatabase::class);

it('syncs XAU/USD from gold-api, deduplicates on quoted_at, and dispatches recalculation only once', function () {
    Queue::fake();

    Http::fake([
        'api.gold-api.com/*' => Http::response([
            'price' => 2650.50,
            'updatedAt' => '2026-12-03T12:00:00Z',
        ], 200),
    ]);

    (new SyncMarketGoldPrice)->handle();
    (new SyncMarketGoldPrice)->handle();

    expect(GoldPriceSnapshot::query()->count())->toBe(1);
    expect(GoldPriceSnapshot::query()->first()->price_usd_per_ounce)->toBe('2650.50000000');

    Queue::assertPushed(RecalculateAutomaticStorePrices::class, 1);
});

it('recalculates automatic store prices transactionally and logs history only when price changes', function () {
    $snapshot = GoldPriceSnapshot::factory()->create([
        'price_usd_per_ounce' => '2650.50000000',
    ]);

    $store = Store::factory()->create([
        'usd_dzd_rate' => '245.0000',
    ]);

    $autoPrice = StoreGoldPrice::factory()->automatic('5.0000', '250.00')->create([
        'store_id' => $store->id,
        'purity' => GoldPurity::K18,
        'origin' => GoldOrigin::Algerian,
        'direction' => GoldDirection::Sell,
        'current_price_dzd' => '15000.00',
    ]);

    $fixedPrice = StoreGoldPrice::factory()->create([
        'store_id' => $store->id,
        'purity' => GoldPurity::K21,
        'origin' => GoldOrigin::Turkish,
        'direction' => GoldDirection::Sell,
        'pricing_mode' => GoldPricingMode::Fixed,
        'fixed_price_dzd' => '19000.00',
        'current_price_dzd' => '19000.00',
    ]);

    (new RecalculateAutomaticStorePrices($snapshot->id, null, PriceChangeSource::MarketUpdate))->handle();

    expect($autoPrice->fresh()->current_price_dzd)->toBe('16691.28');
    expect($fixedPrice->fresh()->current_price_dzd)->toBe('19000.00');
    expect(StoreGoldPriceHistory::query()->where('store_gold_price_id', $autoPrice->id)->count())->toBe(1);

    // Running again with identical snapshot must not create duplicate history
    (new RecalculateAutomaticStorePrices($snapshot->id, null, PriceChangeSource::MarketUpdate))->handle();
    expect(StoreGoldPriceHistory::query()->where('store_gold_price_id', $autoPrice->id)->count())->toBe(1);
});

it('serves latest spot price with staleness flag and comparator prices without leaking usd_dzd_rate', function () {
    GoldPriceSnapshot::factory()->create([
        'price_usd_per_ounce' => '2650.50000000',
        'quoted_at' => now()->subMinutes(15),
    ]);

    $store = Store::factory()->create([
        'wilaya_code' => '16',
        'usd_dzd_rate' => '249.1234',
    ]);

    StoreGoldPrice::factory()->create([
        'store_id' => $store->id,
        'purity' => GoldPurity::K18,
        'origin' => GoldOrigin::Algerian,
        'direction' => GoldDirection::Sell,
        'current_price_dzd' => '16800.00',
        'is_published' => true,
    ]);

    $latest = $this->getJson('/api/gold/latest');
    $latest->assertOk()
        ->assertJsonPath('is_stale', true)
        ->assertJsonPath('usd_per_gram.24k', '85.21555378')
        ->assertJsonPath('usd_per_gram.18k', '63.91166534');

    $prices = $this->getJson('/api/gold/prices?wilaya_code=16&purity=18k&direction=sell');
    $prices->assertOk()
        ->assertJsonCount(1, 'items')
        ->assertJsonPath('items.0.current_price_dzd', '16800.00');

    expect($prices->getContent())->not->toContain('usd_dzd_rate');
    expect($prices->getContent())->not->toContain('249.1234');
});
