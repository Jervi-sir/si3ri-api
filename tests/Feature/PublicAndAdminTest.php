<?php

use App\Enums\ProductStatus;
use App\Enums\StoreStatus;
use App\Models\GoldPriceSnapshot;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

it('renders public pages and never leaks store usd_dzd_rate', function () {
    GoldPriceSnapshot::factory()->create([
        'price_usd_per_ounce' => '2655.00000000',
    ]);

    $store = Store::factory()->create([
        'status' => StoreStatus::Active,
        'is_published' => true,
        'usd_dzd_rate' => '248.7777',
    ]);

    $this->get('/')->assertOk();
    $this->get('/gold')->assertOk();
    $this->get('/gold/history')->assertOk();
    $this->get('/gold/prices')->assertOk();
    $this->get('/gold/calculator')->assertOk();
    $this->get('/marketplace')->assertOk();
    $this->get('/stores')->assertOk();
    $this->get('/pricing')->assertOk();
    $this->get('/for-jewelers')->assertOk();

    $storefront = $this->getJson("/stores/{$store->slug}");
    $storefront->assertOk();
    expect($storefront->getContent())->not->toContain('usd_dzd_rate');
    expect($storefront->getContent())->not->toContain('248.7777');

    $display = $this->getJson("/stores/{$store->slug}/display");
    $display->assertOk()->assertJsonPath('store.slug', $store->slug);
    expect($display->getContent())->not->toContain('usd_dzd_rate');
    expect($display->getContent())->not->toContain('248.7777');

    // Pending store returns 404 for guests, 200 for its owner
    $pendingOwner = User::factory()->create();
    $pending = Store::factory()->pending()->create(['owner_id' => $pendingOwner->id]);
    $this->get("/stores/{$pending->slug}")->assertNotFound();
    $this->get("/stores/{$pending->slug}/display")->assertNotFound();
    $this->actingAs($pendingOwner)->get("/stores/{$pending->slug}")->assertOk();
    $this->actingAs($pendingOwner)->get("/stores/{$pending->slug}/display")->assertOk();
});

it('restricts admin routes to admins and allows store approval and manual gold sync', function () {
    $customer = User::factory()->create();
    $admin = User::factory()->admin()->create();
    $pendingStore = Store::factory()->pending()->create();

    $this->actingAs($customer)->get('/admin')->assertForbidden();
    $this->actingAs($admin)->get('/admin')->assertOk();

    $this->actingAs($admin)
        ->put(route('admin.stores.status', $pendingStore), ['status' => 'active'])
        ->assertRedirect(route('admin.index'));

    $pendingStore->refresh();
    expect($pendingStore->status)->toBe(StoreStatus::Active);
    expect($pendingStore->is_published)->toBeTrue();
    expect($pendingStore->verified_at)->not->toBeNull();

    Http::fake([
        'api.gold-api.com/*' => Http::response([
            'price' => 2662.40,
            'updatedAt' => '2026-12-03T15:00:00Z',
        ], 200),
    ]);

    $this->actingAs($admin)
        ->post(route('admin.gold.sync'))
        ->assertRedirect(route('admin.index'));

    expect(GoldPriceSnapshot::query()->where('price_usd_per_ounce', '2662.40000000')->exists())->toBeTrue();
});

it('serves the marketplace with stores, map coordinates, and products without leaking usd_dzd_rate', function () {
    $store = Store::factory()->create([
        'name' => 'Bijouterie Alger Centre',
        'wilaya_code' => '16',
        'latitude' => '36.7538000',
        'longitude' => '3.0588000',
        'status' => StoreStatus::Active,
        'is_published' => true,
        'usd_dzd_rate' => '249.1234',
    ]);

    Product::factory()->create([
        'store_id' => $store->id,
        'name' => 'Bague Solitaire Or',
        'status' => ProductStatus::Published,
        'is_available' => true,
    ]);

    $this->get('/marketplace')->assertOk();

    $json = $this->getJson('/marketplace?wilaya_code=16');
    $json->assertOk()
        ->assertJsonCount(1, 'stores')
        ->assertJsonPath('stores.0.name', 'Bijouterie Alger Centre')
        ->assertJsonPath('stores.0.latitude', '36.7538000')
        ->assertJsonCount(1, 'products')
        ->assertJsonPath('products.0.name', 'Bague Solitaire Or');

    expect($json->getContent())->not->toContain('249.1234');
});

it('serves store-scoped marketplace catalog without leaking other stores or usd_dzd_rate', function () {
    $storeA = Store::factory()->create([
        'name' => 'Maison A',
        'status' => StoreStatus::Active,
        'is_published' => true,
        'usd_dzd_rate' => '251.9999',
    ]);
    $storeB = Store::factory()->create([
        'name' => 'Maison B',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    Product::factory()->create([
        'store_id' => $storeA->id,
        'name' => 'Collier Maison A',
        'status' => ProductStatus::Published,
        'is_available' => true,
    ]);
    Product::factory()->create([
        'store_id' => $storeB->id,
        'name' => 'Bague Maison B',
        'status' => ProductStatus::Published,
        'is_available' => true,
    ]);

    $this->get("/stores/{$storeA->slug}/products")->assertOk();

    $json = $this->getJson("/stores/{$storeA->slug}/products");
    $json->assertOk()
        ->assertJsonPath('active_store.name', 'Maison A')
        ->assertJsonCount(1, 'products')
        ->assertJsonPath('products.0.name', 'Collier Maison A');

    expect($json->getContent())->not->toContain('251.9999');
});

it('switches locale between French and Arabic with RTL direction persisted in session and cookie', function () {
    $response = $this->postJson(route('locale.update'), ['locale' => 'ar']);

    $response->assertOk()
        ->assertJsonPath('locale', 'ar')
        ->assertJsonPath('dir', 'rtl')
        ->assertPlainCookie('locale', 'ar');

    $page = $this->withSession(['locale' => 'ar'])->get('/');
    $page->assertOk();
    expect($page->getContent())->toContain('dir="rtl"');
    expect($page->getContent())->toContain('lang="ar"');

    $this->postJson(route('locale.update'), ['locale' => 'invalid'])
        ->assertUnprocessable();
});
