<?php

use App\Models\GoldPriceSnapshot;
use Database\Seeders\GoldPriceIntradaySeeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

it('renders the public gold live feed page with saved database snapshots', function () {
    GoldPriceSnapshot::factory()->create([
        'price_usd_per_ounce' => '3900.00000000',
        'quoted_at' => now()->subDays(2),
    ]);

    GoldPriceSnapshot::factory()->create([
        'price_usd_per_ounce' => '3950.00000000',
        'quoted_at' => now()->subDay(),
    ]);

    $this->get('/gold/live')->assertOk();

    $this->getJson('/gold/live')
        ->assertOk()
        ->assertJsonPath('initial_feed.total', 2)
        ->assertJsonPath('initial_feed.items.0.price_usd_per_ounce', '3950.00000000')
        ->assertJsonPath('initial_feed.items.0.delta_usd', 50);
});

it('paginates saved snapshots for infinite scroll and polls newer snapshots via after_id', function () {
    $snapshots = [];
    for ($i = 1; $i <= 7; $i++) {
        $snapshots[] = GoldPriceSnapshot::factory()->create([
            'price_usd_per_ounce' => (string) (3900 + $i * 10).'.00000000',
            'quoted_at' => now()->subHours(10 - $i),
        ]);
    }

    // Page 1 (per_page=5)
    $page1 = $this->getJson('/api/gold/snapshots?per_page=5&page=1');
    $page1->assertOk()
        ->assertJsonCount(5, 'items')
        ->assertJsonPath('total', 7)
        ->assertJsonPath('has_more', true)
        ->assertJsonPath('next_page', 2)
        ->assertJsonPath('items.0.price_usd_per_ounce', '3970.00000000')
        ->assertJsonPath('items.0.delta_usd', 10)
        ->assertJsonPath('items.4.delta_usd', 10);

    // Page 2 (remaining 2 items)
    $page2 = $this->getJson('/api/gold/snapshots?per_page=5&page=2');
    $page2->assertOk()
        ->assertJsonCount(2, 'items')
        ->assertJsonPath('has_more', false)
        ->assertJsonPath('next_page', null)
        ->assertJsonPath('items.0.price_usd_per_ounce', '3920.00000000')
        ->assertJsonPath('items.0.delta_usd', 10)
        ->assertJsonPath('items.1.delta_usd', null);

    // Insert a newer snapshot and poll using after_id
    $anchorId = $snapshots[6]->id;
    GoldPriceSnapshot::factory()->create([
        'price_usd_per_ounce' => '3985.00000000',
        'quoted_at' => now(),
    ]);

    $poll = $this->getJson("/api/gold/snapshots?after_id={$anchorId}");
    $poll->assertOk()
        ->assertJsonCount(1, 'items')
        ->assertJsonPath('items.0.price_usd_per_ounce', '3985.00000000')
        ->assertJsonPath('items.0.delta_usd', 15);
});

it('supports continuous cursor pagination via before on the chart history endpoint', function () {
    // Older than 180 days (beyond initial 1d window)
    GoldPriceSnapshot::factory()->create([
        'price_usd_per_ounce' => '3100.00000000',
        'quoted_at' => now()->subDays(220),
    ]);

    // Inside initial 1d window (last 180 days)
    $recent = GoldPriceSnapshot::factory()->create([
        'price_usd_per_ounce' => '3950.00000000',
        'quoted_at' => now()->subDays(10),
    ]);

    $initial = $this->getJson('/api/gold/history?interval=1d');
    $initial->assertOk()
        ->assertJsonCount(1, 'points')
        ->assertJsonPath('has_more', true)
        ->assertJsonPath('points.0.value', 3950);

    $beforeTs = $recent->quoted_at->subDays(175)->getTimestamp();
    $older = $this->getJson("/api/gold/history?interval=1d&before={$beforeTs}");
    $older->assertOk()
        ->assertJsonCount(1, 'points')
        ->assertJsonPath('has_more', false)
        ->assertJsonPath('points.0.value', 3100);
});

it('fills 5-minute interpolated snapshots between daily snapshots without duplicating existing ones', function () {
    $start = now()->utc()->startOfHour()->subHours(2);
    $end = $start->copy()->addHours(2);

    GoldPriceSnapshot::factory()->create([
        'source' => 'gold_api',
        'price_usd_per_ounce' => '3900.00000000',
        'quoted_at' => $start,
    ]);

    GoldPriceSnapshot::factory()->create([
        'source' => 'gold_api',
        'price_usd_per_ounce' => '3920.00000000',
        'quoted_at' => $end,
    ]);

    // 2 hours = 24 steps of 5 minutes -> 23 intermediate points
    $inserted = GoldPriceIntradaySeeder::fillGaps(intervalMinutes: 5);

    expect($inserted)->toBe(23);
    expect(GoldPriceSnapshot::query()->count())->toBe(25);
    expect(GoldPriceSnapshot::query()->where('source', GoldPriceIntradaySeeder::SOURCE)->count())->toBe(23);

    // Re-running does not add duplicates
    expect(GoldPriceIntradaySeeder::fillGaps(intervalMinutes: 5))->toBe(0);
    expect(GoldPriceSnapshot::query()->count())->toBe(25);
});

it('caches gold market endpoints and invalidates when a new snapshot is saved', function () {
    Cache::flush();

    GoldPriceSnapshot::factory()->create([
        'price_usd_per_ounce' => '3900.00000000',
        'quoted_at' => now()->subMinutes(10),
    ]);

    // Warm caches
    $this->getJson('/api/gold/latest')->assertOk()->assertJsonPath('snapshot.price_usd_per_ounce', '3900.00000000');
    $this->getJson('/api/gold/history?interval=1h')->assertOk()->assertJsonCount(1, 'points');
    $this->getJson('/api/gold/snapshots?per_page=15&page=1')->assertOk()->assertJsonPath('total', 1);

    // Second calls must not query gold_price_snapshots
    DB::flushQueryLog();
    DB::enableQueryLog();

    $this->getJson('/api/gold/latest')->assertOk();
    $this->getJson('/api/gold/history?interval=1h')->assertOk();
    $this->getJson('/api/gold/snapshots?per_page=15&page=1')->assertOk();

    $snapshotQueries = collect(DB::getQueryLog())
        ->filter(fn (array $entry): bool => str_contains((string) $entry['query'], 'gold_price_snapshots'))
        ->count();
    DB::disableQueryLog();

    expect($snapshotQueries)->toBe(0);

    // Saving a new snapshot bumps cache version and exposes the fresh price
    GoldPriceSnapshot::factory()->create([
        'price_usd_per_ounce' => '3999.00000000',
        'quoted_at' => now(),
    ]);

    $this->getJson('/api/gold/latest')->assertOk()->assertJsonPath('snapshot.price_usd_per_ounce', '3999.00000000');
    $this->getJson('/api/gold/snapshots?per_page=15&page=1')->assertOk()->assertJsonPath('total', 2);
});
