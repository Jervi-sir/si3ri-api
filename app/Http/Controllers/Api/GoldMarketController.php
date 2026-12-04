<?php

namespace App\Http\Controllers\Api;

use App\Enums\GoldDirection;
use App\Enums\GoldOrigin;
use App\Enums\GoldPurity;
use App\Enums\StoreStatus;
use App\Http\Controllers\Controller;
use App\Models\GoldPriceSnapshot;
use App\Models\StoreGoldPrice;
use App\Support\GoldMath;
use App\Support\Wilayas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GoldMarketController extends Controller
{
    /**
     * Latest international XAU/USD spot snapshot + karat USD/g breakdown.
     *
     * Visual JSON shape:
     * {
     *   "snapshot": { "id": 1, "source": "gold_api", "price_usd_per_ounce": "2651.25000000", "quoted_at": "...", "age_seconds": 42 },
     *   "is_stale": false,
     *   "staleness_threshold_seconds": 300,
     *   "usd_per_gram": { "24k": "...", "22k": "...", "21k": "...", "18k": "...", "14k": "...", "10k": "...", "9k": "..." }
     * }
     */
    public function latest(): JsonResponse
    {
        $threshold = (int) config('si3ri.gold_api.staleness_threshold_seconds', 300);
        $snapshot = GoldPriceSnapshot::latestSnapshot();

        if ($snapshot === null) {
            return response()->json([
                'snapshot' => null,
                'is_stale' => true,
                'staleness_threshold_seconds' => $threshold,
                'usd_per_gram' => [],
            ]);
        }

        $ageSeconds = max(0, (int) $snapshot->quoted_at->diffInSeconds(now()));

        return response()->json([
            'snapshot' => [
                'id' => $snapshot->id,
                'source' => $snapshot->source,
                'price_usd_per_ounce' => (string) $snapshot->price_usd_per_ounce,
                'quoted_at' => $snapshot->quoted_at->toIso8601String(),
                'age_seconds' => $ageSeconds,
            ],
            'is_stale' => $ageSeconds > $threshold,
            'staleness_threshold_seconds' => $threshold,
            'usd_per_gram' => GoldMath::allPuritiesUsdPerGram((string) $snapshot->price_usd_per_ounce),
        ]);
    }

    /**
     * Historical XAU/USD series for Lightweight Charts.
     *
     * Visual JSON shape:
     * {
     *   "interval": "1h",
     *   "points": [
     *     { "time": 1733200000, "value": 2651.25, "price_usd_per_ounce": "2651.25000000", "quoted_at": "..." }
     *   ]
     * }
     */
    public function history(Request $request): JsonResponse
    {
        $interval = (string) $request->query('interval', '1h');
        $allowed = ['1m', '5m', '15m', '1h', '1d'];

        if (! in_array($interval, $allowed, true)) {
            $interval = '1h';
        }

        $since = match ($interval) {
            '1m' => now()->subHours(2),
            '5m' => now()->subHours(6),
            '15m' => now()->subHours(24),
            '1h' => now()->subDays(7),
            '1d' => now()->subDays(90),
        };

        $bucketSeconds = match ($interval) {
            '1m' => 60,
            '5m' => 300,
            '15m' => 900,
            '1h' => 3600,
            '1d' => 86400,
        };

        $snapshots = GoldPriceSnapshot::query()
            ->where('quoted_at', '>=', $since)
            ->orderBy('quoted_at')
            ->get();

        $buckets = [];
        foreach ($snapshots as $snap) {
            $ts = $snap->quoted_at->getTimestamp();
            $bucketKey = intdiv($ts, $bucketSeconds) * $bucketSeconds;
            $val = (float) $snap->price_usd_per_ounce;

            if (! isset($buckets[$bucketKey])) {
                $buckets[$bucketKey] = [
                    'time' => $bucketKey,
                    'value' => $val,
                    'open' => $val,
                    'high' => $val,
                    'low' => $val,
                    'close' => $val,
                    'price_usd_per_ounce' => (string) $snap->price_usd_per_ounce,
                    'quoted_at' => $snap->quoted_at->toIso8601String(),
                ];
            } else {
                $buckets[$bucketKey]['high'] = max($buckets[$bucketKey]['high'], $val);
                $buckets[$bucketKey]['low'] = min($buckets[$bucketKey]['low'], $val);
                $buckets[$bucketKey]['close'] = $val;
                $buckets[$bucketKey]['value'] = $val;
                $buckets[$bucketKey]['price_usd_per_ounce'] = (string) $snap->price_usd_per_ounce;
                $buckets[$bucketKey]['quoted_at'] = $snap->quoted_at->toIso8601String();
            }
        }

        $points = array_values($buckets);
        $summary = null;

        if ($points !== []) {
            $firstOpen = $points[0]['open'];
            $lastClose = $points[array_key_last($points)]['close'];
            $high = max(array_column($points, 'high'));
            $low = min(array_column($points, 'low'));
            $changePct = $firstOpen > 0
                ? round((($lastClose - $firstOpen) / $firstOpen) * 100, 2)
                : 0.0;

            $summary = [
                'high' => $high,
                'low' => $low,
                'change_pct' => $changePct,
            ];
        }

        return response()->json([
            'interval' => $interval,
            'points' => $points,
            'summary' => $summary,
        ]);
    }

    /**
     * Public Algerian jeweler gold price comparator (never exposes usd_dzd_rate).
     *
     * Visual JSON shape:
     * {
     *   "filters": { "wilaya_code": "16", "purity": "18k", "origin": "algerian", "direction": "sell", "sort": "price_asc" },
     *   "items": [
     *     {
     *       "id": "...",
     *       "purity": "18k",
     *       "origin": "algerian",
     *       "direction": "sell",
     *       "pricing_mode": "automatic",
     *       "current_price_dzd": "16691.28",
     *       "updated_at": "...",
     *       "store": { "id": "...", "name": "...", "slug": "...", "wilaya_code": "16", "wilaya_name": "Alger", "phone": "...", "verified_at": "..." }
     *     }
     *   ]
     * }
     */
    public function prices(Request $request): JsonResponse
    {
        $wilayaCode = $request->string('wilaya_code')->toString();
        $purity = $request->string('purity')->toString();
        $origin = $request->string('origin')->toString();
        $direction = $request->string('direction', 'sell')->toString();
        $sort = $request->string('sort', 'price_asc')->toString();

        $query = StoreGoldPrice::query()
            ->with(['store:id,name,slug,wilaya_code,phone,address,logo_url,verified_at,status,is_published'])
            ->where('is_published', true)
            ->whereNotNull('current_price_dzd')
            ->whereHas('store', function ($storeQuery) use ($wilayaCode): void {
                $storeQuery
                    ->where('status', StoreStatus::Active)
                    ->where('is_published', true);

                if ($wilayaCode !== '') {
                    $storeQuery->where('wilaya_code', $wilayaCode);
                }
            });

        if ($purity !== '' && GoldPurity::tryFrom($purity) !== null) {
            $query->where('purity', $purity);
        }

        if ($origin !== '' && GoldOrigin::tryFrom($origin) !== null) {
            $query->where('origin', $origin);
        }

        if ($direction !== '' && GoldDirection::tryFrom($direction) !== null) {
            $query->where('direction', $direction);
        }

        match ($sort) {
            'price_desc' => $query->orderByDesc('current_price_dzd'),
            'updated_desc' => $query->orderByDesc('updated_at'),
            default => $query->orderBy('current_price_dzd'),
        };

        $items = $query->limit(100)->get()->map(fn (StoreGoldPrice $row): array => [
            'id' => $row->id,
            'purity' => $row->purity->value,
            'origin' => $row->origin->value,
            'direction' => $row->direction->value,
            'pricing_mode' => $row->pricing_mode->value,
            'current_price_dzd' => (string) $row->current_price_dzd,
            'updated_at' => $row->updated_at?->toIso8601String(),
            'store' => [
                'id' => $row->store?->id,
                'name' => $row->store?->name,
                'slug' => $row->store?->slug,
                'wilaya_code' => $row->store?->wilaya_code,
                'wilaya_name' => Wilayas::name($row->store?->wilaya_code),
                'phone' => $row->store?->phone,
                'address' => $row->store?->address,
                'logo_url' => $row->store?->logo_url,
                'verified_at' => $row->store?->verified_at?->toIso8601String(),
            ],
        ])->values()->all();

        return response()->json([
            'filters' => [
                'wilaya_code' => $wilayaCode !== '' ? $wilayaCode : null,
                'purity' => $purity !== '' ? $purity : null,
                'origin' => $origin !== '' ? $origin : null,
                'direction' => $direction !== '' ? $direction : null,
                'sort' => $sort,
            ],
            'items' => $items,
        ]);
    }
}
