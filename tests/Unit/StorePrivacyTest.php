<?php

use App\Models\Store;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

it('never serializes usd_dzd_rate in store array or json output', function () {
    $store = Store::factory()->create([
        'usd_dzd_rate' => '247.5000',
    ]);

    expect($store->toArray())->not->toHaveKey('usd_dzd_rate');
    expect($store->toJson())->not->toContain('usd_dzd_rate');
    expect($store->usd_dzd_rate)->toBe('247.5000');
});
