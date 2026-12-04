<?php

use App\Models\GoldPriceSnapshot;
use App\Models\User;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

it('restricts gold history import to admins', function () {
    $customer = User::factory()->create();

    $this->post(route('admin.gold.history.import'))
        ->assertRedirect(route('login'));

    $this->actingAs($customer)
        ->post(route('admin.gold.history.import'))
        ->assertForbidden();
});

it('imports historical gold prices and deduplicates existing snapshots', function () {
    config()->set('si3ri.gold_api.api_key', 'test-gold-api-key');

    Http::preventStrayRequests();
    Http::fake([
        'api.gold-api.com/history*' => Http::response([
            [
                'day' => '2026-02-19 00:00:00',
                'max_price' => '5022.600100',
            ],
            [
                'day' => '2026-02-18 00:00:00',
                'max_price' => '5009.899900',
            ],
            [
                'day' => '2026-02-17 00:00:00',
                'max_price' => '4991.100100',
            ],
        ], 200),
    ]);

    $admin = User::factory()->admin()->create();

    $response = $this->actingAs($admin)->postJson(route('admin.gold.history.import'), [
        'symbol' => 'XAU',
        'start_timestamp' => 1771053764,
        'end_timestamp' => 1771485764,
        'group_by' => 'day',
        'aggregation' => 'max',
        'order_by' => 'desc',
    ]);

    $response->assertOk()
        ->assertJson([
            'ok' => true,
            'fetched' => 3,
            'created' => 3,
            'skipped' => 0,
            'error' => null,
        ]);

    Http::assertSent(function (Request $request): bool {
        return str_starts_with($request->url(), 'https://api.gold-api.com/history')
            && $request->hasHeader('x-api-key', 'test-gold-api-key')
            && $request['symbol'] === 'XAU'
            && (int) $request['startTimestamp'] === 1771053764
            && (int) $request['endTimestamp'] === 1771485764
            && $request['groupBy'] === 'day'
            && $request['aggregation'] === 'max'
            && $request['orderBy'] === 'desc';
    });

    expect(GoldPriceSnapshot::query()->count())->toBe(3);
    expect(
        GoldPriceSnapshot::query()
            ->where('price_usd_per_ounce', '5022.60010000')
            ->exists()
    )->toBeTrue();

    // Re-running with the same data skips duplicates
    $secondResponse = $this->actingAs($admin)->postJson(route('admin.gold.history.import'), [
        'start_timestamp' => 1771053764,
        'end_timestamp' => 1771485764,
    ]);

    $secondResponse->assertOk()
        ->assertJson([
            'ok' => true,
            'fetched' => 3,
            'created' => 0,
            'skipped' => 3,
        ]);

    expect(GoldPriceSnapshot::query()->count())->toBe(3);
});

it('fails gracefully when gold api key is missing or upstream returns rate limit', function () {
    $admin = User::factory()->admin()->create();

    config()->set('si3ri.gold_api.api_key', '');

    $this->actingAs($admin)
        ->postJson(route('admin.gold.history.import'))
        ->assertStatus(422)
        ->assertJson([
            'ok' => false,
            'error' => 'GOLD_API_KEY is not configured.',
        ]);

    config()->set('si3ri.gold_api.api_key', 'test-gold-api-key');

    Http::preventStrayRequests();
    Http::fake([
        'api.gold-api.com/history*' => Http::response(['message' => 'Rate limit exceeded'], 429),
    ]);

    $this->actingAs($admin)
        ->postJson(route('admin.gold.history.import'))
        ->assertStatus(422)
        ->assertJson([
            'ok' => false,
            'error' => 'Gold-API history returned HTTP 429.',
        ]);
});

it('validates timestamp range and query options', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->postJson(route('admin.gold.history.import'), [
            'start_timestamp' => 1771485764,
            'end_timestamp' => 1771053764,
        ])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['end_timestamp']);

    $this->actingAs($admin)
        ->postJson(route('admin.gold.history.import'), [
            'group_by' => 'invalid',
            'aggregation' => 'median',
        ])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['group_by', 'aggregation']);
});
