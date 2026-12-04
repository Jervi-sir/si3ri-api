<?php

namespace App\Jobs;

use App\Enums\PriceChangeSource;
use App\Models\GoldPriceSnapshot;
use App\Support\GoldMath;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SyncMarketGoldPrice implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $uniqueFor = 30;

    public function handle(): void
    {
        if (! Cache::add('gold_api_sync_cooldown', true, 30)) {
            return;
        }

        $url = (string) config('si3ri.gold_api.url', 'https://api.gold-api.com/price/XAU/USD');

        $response = Http::timeout(10)
            ->retry(2, 250)
            ->acceptJson()
            ->get($url);

        if (! $response->successful()) {
            Log::warning('Gold-API sync failed', [
                'status' => $response->status(),
                'url' => $url,
            ]);

            return;
        }

        $payload = $response->json();

        if (! is_array($payload) || ! isset($payload['price']) || ! is_numeric((string) $payload['price'])) {
            Log::warning('Gold-API returned invalid payload', ['payload' => $payload]);

            return;
        }

        $priceUsdPerOunce = GoldMath::normalize((string) $payload['price'], 8);
        $quotedAt = $this->resolveQuotedAt($payload['updatedAt'] ?? null);

        $snapshot = GoldPriceSnapshot::query()->firstOrCreate(
            [
                'source' => 'gold_api',
                'quoted_at' => $quotedAt,
            ],
            [
                'price_usd_per_ounce' => $priceUsdPerOunce,
                'created_at' => now(),
            ],
        );

        if ($snapshot->wasRecentlyCreated) {
            RecalculateAutomaticStorePrices::dispatch(
                snapshotId: $snapshot->id,
                changeSource: PriceChangeSource::MarketUpdate,
            );
        }
    }

    private function resolveQuotedAt(mixed $raw): Carbon
    {
        if (is_int($raw) || (is_string($raw) && ctype_digit($raw))) {
            return Carbon::createFromTimestamp((int) $raw)->utc();
        }

        if (is_string($raw) && $raw !== '') {
            return Carbon::parse($raw)->utc();
        }

        return Carbon::now()->utc()->startOfSecond();
    }
}
