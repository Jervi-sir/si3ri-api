<?php

use App\Enums\GoldDirection;
use App\Enums\GoldOrigin;
use App\Enums\GoldPricingMode;
use App\Enums\GoldPurity;
use App\Enums\PriceChangeSource;
use App\Enums\ProductPricingMode;
use App\Enums\ProductStatus;
use App\Enums\StoreStatus;
use App\Models\GoldPriceSnapshot;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\ProductView;
use App\Models\Store;
use App\Models\StoreGoldPrice;
use App\Models\StoreGoldPriceHistory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

it('allows a jeweler to create a store directly owned by them in pending status', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post('/dashboard/stores', [
        'name' => 'Bijouterie El Aurassi',
        'wilaya_code' => '16',
        'phone' => '+213550112233',
        'address' => 'Alger Centre',
    ]);

    $store = Store::query()->where('owner_id', $user->id)->first();
    expect($store)->not->toBeNull();
    expect($store->status)->toBe(StoreStatus::Pending);
    expect($store->is_published)->toBeFalse();

    $response->assertRedirect(route('dashboard.stores.show', $store));
});

it('prevents publishing a store that is not active and enforces owner-only access', function () {
    $owner = User::factory()->create();
    $intruder = User::factory()->create();

    $store = Store::factory()->pending()->create(['owner_id' => $owner->id]);

    $this->actingAs($intruder)
        ->getJson(route('dashboard.stores.show', $store))
        ->assertForbidden();

    $this->actingAs($owner)
        ->put(route('dashboard.stores.update', $store), [
            'name' => $store->name,
            'wilaya_code' => $store->wilaya_code,
            'is_published' => true,
        ])
        ->assertRedirect();

    expect($store->fresh()->is_published)->toBeFalse();
});

it('recalculates automatic gold prices immediately when store owner updates usd_dzd_rate', function () {
    $owner = User::factory()->create();
    $store = Store::factory()->create([
        'owner_id' => $owner->id,
        'usd_dzd_rate' => '240.0000',
    ]);

    GoldPriceSnapshot::factory()->create([
        'price_usd_per_ounce' => '2650.50000000',
    ]);

    $goldPrice = StoreGoldPrice::factory()->automatic('5.0000', '250.00')->create([
        'store_id' => $store->id,
        'purity' => GoldPurity::K18,
        'origin' => GoldOrigin::Algerian,
        'direction' => GoldDirection::Sell,
        'current_price_dzd' => '16000.00',
    ]);

    $this->actingAs($owner)
        ->put(route('dashboard.stores.exchange-rate.update', $store), [
            'usd_dzd_rate' => '245',
        ])
        ->assertRedirect(route('dashboard.stores.gold-prices.index', $store));

    expect($store->fresh()->usd_dzd_rate)->toBe('245.0000');
    expect($goldPrice->fresh()->current_price_dzd)->toBe('16691.28');
    expect(StoreGoldPriceHistory::query()->where('store_gold_price_id', $goldPrice->id)->count())->toBe(1);
});

it('creates weight-based products and returns exact computed_price_dzd', function () {
    $owner = User::factory()->create();
    $store = Store::factory()->create(['owner_id' => $owner->id]);
    $category = ProductCategory::factory()->create();

    StoreGoldPrice::factory()->create([
        'store_id' => $store->id,
        'purity' => GoldPurity::K18,
        'origin' => GoldOrigin::Italian,
        'direction' => GoldDirection::Sell,
        'pricing_mode' => GoldPricingMode::Fixed,
        'fixed_price_dzd' => '16691.28',
        'current_price_dzd' => '16691.28',
    ]);

    $this->actingAs($owner)->post(route('dashboard.stores.products.store', $store), [
        'category_id' => $category->id,
        'name' => 'Collier Milan 18k',
        'purity' => '18k',
        'origin' => 'italian',
        'weight_grams' => '4.25',
        'pricing_mode' => ProductPricingMode::WeightBased->value,
        'craftsmanship_fee_dzd' => '9500',
        'status' => ProductStatus::Published->value,
        'is_available' => true,
    ])->assertRedirect();

    $response = $this->actingAs($owner)->getJson(route('dashboard.stores.products.index', $store));
    $response->assertOk()
        ->assertJsonPath('products.0.name', 'Collier Milan 18k')
        ->assertJsonPath('products.0.computed_price_dzd', '80437.94');
});

it('tracks unique product visitors and view history excluding owner previews', function () {
    $owner = User::factory()->create();
    $store = Store::factory()->create([
        'owner_id' => $owner->id,
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);
    $product = Product::factory()->create([
        'store_id' => $store->id,
        'status' => ProductStatus::Published,
    ]);

    // Owner preview should not count as a visitor view
    $this->actingAs($owner)->get("/marketplace/{$product->slug}")->assertOk();
    expect(ProductView::query()->count())->toBe(0);

    // Public guest visit records 1 view; duplicate within 30m is deduplicated
    Auth::logout();
    $this->get("/marketplace/{$product->slug}")->assertOk();
    $this->get("/marketplace/{$product->slug}")->assertOk();

    $stats = $this->actingAs($owner)->getJson(route('dashboard.stores.products.index', $store));
    $stats->assertOk()
        ->assertJsonPath('products.0.views_count', 1)
        ->assertJsonPath('products.0.unique_visitors_count', 1)
        ->assertJsonPath('view_stats.total_views', 1)
        ->assertJsonPath('view_stats.total_unique_visitors', 1)
        ->assertJsonCount(1, 'view_history');
});

it('paginates store gold price history', function () {
    $owner = User::factory()->create();
    $store = Store::factory()->create(['owner_id' => $owner->id]);
    $goldPrice = StoreGoldPrice::factory()->create([
        'store_id' => $store->id,
        'purity' => GoldPurity::K18,
        'origin' => GoldOrigin::Algerian,
        'direction' => GoldDirection::Sell,
        'pricing_mode' => GoldPricingMode::Fixed,
    ]);

    foreach (range(1, 25) as $i) {
        StoreGoldPriceHistory::query()->create([
            'store_gold_price_id' => $goldPrice->id,
            'pricing_mode' => GoldPricingMode::Fixed,
            'previous_price_dzd' => 15000 + $i - 1,
            'price_dzd' => 15000 + $i,
            'change_source' => PriceChangeSource::Manual,
            'changed_by' => $owner->id,
            'created_at' => now()->subMinutes(30 - $i),
        ]);
    }

    $page1 = $this->actingAs($owner)->getJson(route('dashboard.stores.gold-prices.history', $store));
    $page1->assertOk()
        ->assertJsonCount(20, 'history.data')
        ->assertJsonPath('history.total', 25)
        ->assertJsonPath('history.last_page', 2);

    $page2 = $this->actingAs($owner)->getJson(route('dashboard.stores.gold-prices.history', [
        'store' => $store->id,
        'page' => 2,
    ]));
    $page2->assertOk()
        ->assertJsonCount(5, 'history.data')
        ->assertJsonPath('history.current_page', 2);
});

it('paginates international market snapshots on the store market page', function () {
    $owner = User::factory()->create();
    $store = Store::factory()->create([
        'owner_id' => $owner->id,
        'usd_dzd_rate' => 245,
    ]);

    foreach (range(1, 20) as $i) {
        GoldPriceSnapshot::query()->create([
            'source' => 'goldapi',
            'price_usd_per_ounce' => 2600 + $i,
            'quoted_at' => now()->subMinutes(25 - $i),
            'created_at' => now()->subMinutes(25 - $i),
        ]);
    }

    $page1 = $this->actingAs($owner)->getJson(route('dashboard.stores.market', $store));
    $page1->assertOk()
        ->assertJsonCount(15, 'snapshots.data')
        ->assertJsonPath('snapshots.total', 20)
        ->assertJsonPath('snapshots.last_page', 2);

    $page2 = $this->actingAs($owner)->getJson(route('dashboard.stores.market', [
        'store' => $store->id,
        'page' => 2,
    ]));
    $page2->assertOk()
        ->assertJsonCount(5, 'snapshots.data')
        ->assertJsonPath('snapshots.current_page', 2);
});

it('supports promoting products for the storefront carousel in dashboard CRUD and public storefront', function () {
    $owner = User::factory()->create();
    $store = Store::factory()->create([
        'owner_id' => $owner->id,
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    $create = $this->actingAs($owner)->postJson(route('dashboard.stores.products.store', $store), [
        'name' => 'Parure Royale 18k',
        'origin' => 'italian',
        'pricing_mode' => 'fixed',
        'fixed_price_dzd' => 195000,
        'status' => 'published',
        'is_available' => true,
        'is_promoted' => true,
    ]);
    $create->assertCreated();

    $product = Product::query()->findOrFail($create->json('product_id'));
    expect($product->is_promoted)->toBeTrue();

    // Dashboard overview exposes promoted_products
    $show = $this->actingAs($owner)->getJson(route('dashboard.stores.show', $store));
    $show->assertOk()
        ->assertJsonPath('stats.promoted_products_count', 1)
        ->assertJsonPath('promoted_products.0.name', 'Parure Royale 18k');

    // Public storefront exposes is_promoted
    $public = $this->getJson(route('stores.show', $store->slug));
    $public->assertOk()
        ->assertJsonPath('products.0.is_promoted', true);

    // Unpromoting via update works
    $this->actingAs($owner)->putJson(route('dashboard.stores.products.update', [$store, $product]), [
        'name' => 'Parure Royale 18k',
        'origin' => 'italian',
        'pricing_mode' => 'fixed',
        'fixed_price_dzd' => 195000,
        'status' => 'published',
        'is_available' => true,
        'is_promoted' => false,
    ])->assertOk();

    expect($product->fresh()->is_promoted)->toBeFalse();
});

it('uploads store logo, cover image, and saves exact GPS coordinates for the storefront', function () {
    Storage::fake('public');

    $owner = User::factory()->create();
    $store = Store::factory()->create([
        'owner_id' => $owner->id,
        'wilaya_code' => '16',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    $response = $this->actingAs($owner)->postJson(route('dashboard.stores.update', $store), [
        '_method' => 'put',
        'name' => 'Maison Orfèvre Alger',
        'wilaya_code' => '16',
        'address' => 'Rue Didouche Mourad',
        'latitude' => '36.765432',
        'longitude' => '3.054321',
        'is_published' => true,
        'logo' => UploadedFile::fake()->image('logo.jpg', 400, 400),
        'cover' => UploadedFile::fake()->image('cover.jpg', 1200, 400),
    ]);

    $response->assertOk()
        ->assertJsonPath('store.name', 'Maison Orfèvre Alger')
        ->assertJsonPath('store.latitude', '36.7654320')
        ->assertJsonPath('store.longitude', '3.0543210');

    $fresh = $store->fresh();
    expect($fresh->logo_url)->not->toBeNull();
    expect($fresh->cover_url)->not->toBeNull();

    $public = $this->getJson(route('stores.show', $fresh->slug));
    $public->assertOk()
        ->assertJsonPath('store.logo_url', $fresh->logo_url)
        ->assertJsonPath('store.cover_url', $fresh->cover_url)
        ->assertJsonPath('store.latitude', '36.7654320')
        ->assertJsonPath('store.longitude', '3.0543210');
});
