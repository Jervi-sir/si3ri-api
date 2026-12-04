<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\GoldPricingMode;
use App\Enums\GoldPurity;
use App\Enums\PriceChangeSource;
use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\UpsertStoreGoldPriceRequest;
use App\Models\GoldPriceSnapshot;
use App\Models\Store;
use App\Models\StoreGoldPrice;
use App\Models\StoreGoldPriceHistory;
use App\Support\GoldMath;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class StoreGoldPriceController extends Controller
{
    /**
     * Manage store gold prices (owner/admin only).
     *
     * Visual JSON / Inertia props shape:
     * {
     *   "store": { "id": "...", "name": "...", "slug": "...", "usd_dzd_rate": "245.0000" },
     *   "latest_spot": { "price_usd_per_ounce": "2651.25000000", "quoted_at": "...", "usd_per_gram": { ... } } | null,
     *   "prices": [
     *     {
     *       "id": "...", "purity": "18k", "origin": "algerian", "direction": "sell",
     *       "pricing_mode": "automatic", "fixed_price_dzd": null,
     *       "adjustment_percentage": "3.5000", "adjustment_amount_dzd": "200.00",
     *       "current_price_dzd": "16500.00", "is_published": true, "updated_at": "..."
     *     }
     *   ]
     * }
     */
    public function index(Request $request, Store $store): Response|JsonResponse
    {
        Gate::authorize('manage', $store);

        $snapshot = GoldPriceSnapshot::latestSnapshot();

        $prices = $store->goldPrices()
            ->orderBy('purity')
            ->orderBy('origin')
            ->orderBy('direction')
            ->get()
            ->map(fn (StoreGoldPrice $row): array => [
                'id' => $row->id,
                'purity' => $row->purity->value,
                'origin' => $row->origin->value,
                'direction' => $row->direction->value,
                'pricing_mode' => $row->pricing_mode->value,
                'fixed_price_dzd' => $row->fixed_price_dzd !== null ? (string) $row->fixed_price_dzd : null,
                'adjustment_percentage' => (string) $row->adjustment_percentage,
                'adjustment_amount_dzd' => (string) $row->adjustment_amount_dzd,
                'current_price_dzd' => $row->current_price_dzd !== null ? (string) $row->current_price_dzd : null,
                'is_published' => $row->is_published,
                'updated_at' => $row->updated_at?->toIso8601String(),
            ])
            ->values()
            ->all();

        $payload = [
            'store' => [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
                'status' => $store->status->value,
                'usd_dzd_rate' => $store->usd_dzd_rate !== null ? (string) $store->usd_dzd_rate : null,
            ],
            'latest_spot' => $snapshot ? [
                'id' => $snapshot->id,
                'price_usd_per_ounce' => (string) $snapshot->price_usd_per_ounce,
                'quoted_at' => $snapshot->quoted_at->toIso8601String(),
                'usd_per_gram' => GoldMath::allPuritiesUsdPerGram((string) $snapshot->price_usd_per_ounce),
            ] : null,
            'prices' => $prices,
        ];

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json($payload);
        }

        return Inertia::render('dashboard/stores/gold-prices', $payload);
    }

    /**
     * Upsert a store gold price row (fixed or automatic) and log history on change.
     */
    public function upsert(UpsertStoreGoldPriceRequest $request, Store $store): RedirectResponse|JsonResponse
    {
        Gate::authorize('manage', $store);

        $validated = $request->validated();
        $mode = GoldPricingMode::from((string) $validated['pricing_mode']);
        $purity = GoldPurity::from((string) $validated['purity']);
        $adjPct = GoldMath::normalize((string) ($validated['adjustment_percentage'] ?? '0'), 4);
        $adjAmt = GoldMath::normalize((string) ($validated['adjustment_amount_dzd'] ?? '0'), 2);
        $fixedPrice = isset($validated['fixed_price_dzd'])
            ? GoldMath::normalize((string) $validated['fixed_price_dzd'], 2)
            : null;

        $snapshot = GoldPriceSnapshot::latestSnapshot();

        $computedPrice = null;
        if ($mode === GoldPricingMode::Fixed) {
            $computedPrice = $fixedPrice;
        } elseif ($snapshot !== null && $store->usd_dzd_rate !== null) {
            $computedPrice = GoldMath::automaticStorePriceDzd(
                priceUsdPerOunce: (string) $snapshot->price_usd_per_ounce,
                purity: $purity,
                usdDzdRate: (string) $store->usd_dzd_rate,
                adjustmentPercentage: $adjPct,
                adjustmentAmountDzd: $adjAmt,
            );
        }

        $row = DB::transaction(function () use ($store, $validated, $mode, $fixedPrice, $adjPct, $adjAmt, $computedPrice, $snapshot, $request): StoreGoldPrice {
            $existing = StoreGoldPrice::query()
                ->where('store_id', $store->id)
                ->where('purity', $validated['purity'])
                ->where('origin', $validated['origin'])
                ->where('direction', $validated['direction'])
                ->lockForUpdate()
                ->first();

            $previousPrice = $existing?->current_price_dzd !== null
                ? GoldMath::normalize((string) $existing->current_price_dzd, 2)
                : null;

            $row = StoreGoldPrice::query()->updateOrCreate(
                [
                    'store_id' => $store->id,
                    'purity' => $validated['purity'],
                    'origin' => $validated['origin'],
                    'direction' => $validated['direction'],
                ],
                [
                    'pricing_mode' => $mode,
                    'fixed_price_dzd' => $mode === GoldPricingMode::Fixed ? $fixedPrice : null,
                    'adjustment_percentage' => $adjPct,
                    'adjustment_amount_dzd' => $adjAmt,
                    'current_price_dzd' => $computedPrice,
                    'is_published' => (bool) ($validated['is_published'] ?? true),
                ],
            );

            if ($computedPrice !== null && $previousPrice !== $computedPrice) {
                StoreGoldPriceHistory::query()->create([
                    'store_gold_price_id' => $row->id,
                    'gold_price_snapshot_id' => $mode === GoldPricingMode::Automatic ? $snapshot?->id : null,
                    'pricing_mode' => $mode,
                    'previous_price_dzd' => $previousPrice,
                    'price_dzd' => $computedPrice,
                    'usd_dzd_rate' => $mode === GoldPricingMode::Automatic ? $store->usd_dzd_rate : null,
                    'adjustment_percentage' => $adjPct,
                    'adjustment_amount_dzd' => $adjAmt,
                    'changed_by' => $request->user()->id,
                    'change_source' => PriceChangeSource::Manual,
                    'created_at' => now(),
                ]);
            }

            return $row;
        });

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json([
                'price' => [
                    'id' => $row->id,
                    'current_price_dzd' => $row->current_price_dzd !== null ? (string) $row->current_price_dzd : null,
                ],
            ]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Tarif enregistré avec succès.',
        ]);

        return to_route('dashboard.stores.gold-prices.index', $store);
    }

    public function destroy(Request $request, Store $store, StoreGoldPrice $goldPrice): RedirectResponse|JsonResponse
    {
        Gate::authorize('manage', $store);

        abort_unless($goldPrice->store_id === $store->id, 404);

        $goldPrice->delete();

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json(['deleted' => true]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Tarif supprimé.',
        ]);

        return to_route('dashboard.stores.gold-prices.index', $store);
    }

    /**
     * Audit trail of all effective store gold price changes.
     *
     * Visual JSON / Inertia props shape:
     * {
     *   "store": { "id": "...", "name": "..." },
     *   "history": [
     *     {
     *       "id": 1, "purity": "18k", "origin": "algerian", "direction": "sell",
     *       "pricing_mode": "automatic", "previous_price_dzd": "16000.00", "price_dzd": "16691.28",
     *       "usd_dzd_rate": "245.0000", "change_source": "market_update", "created_at": "..."
     *     }
     *   ]
     * }
     */
    public function history(Request $request, Store $store): Response|JsonResponse
    {
        Gate::authorize('manage', $store);

        $paginator = StoreGoldPriceHistory::query()
            ->with(['storeGoldPrice:id,store_id,purity,origin,direction', 'changedByUser:id,first_name,last_name'])
            ->whereHas('storeGoldPrice', fn ($q) => $q->where('store_id', $store->id))
            ->latest('created_at')
            ->paginate(20)
            ->withQueryString();

        $formattedRows = collect($paginator->items())
            ->map(fn (StoreGoldPriceHistory $item): array => [
                'id' => $item->id,
                'purity' => $item->storeGoldPrice?->purity->value,
                'origin' => $item->storeGoldPrice?->origin->value,
                'direction' => $item->storeGoldPrice?->direction->value,
                'pricing_mode' => $item->pricing_mode->value,
                'previous_price_dzd' => $item->previous_price_dzd !== null ? (string) $item->previous_price_dzd : null,
                'price_dzd' => (string) $item->price_dzd,
                'usd_dzd_rate' => $item->usd_dzd_rate !== null ? (string) $item->usd_dzd_rate : null,
                'adjustment_percentage' => (string) $item->adjustment_percentage,
                'adjustment_amount_dzd' => (string) $item->adjustment_amount_dzd,
                'change_source' => $item->change_source->value,
                'changed_by_name' => $item->changedByUser?->name,
                'created_at' => $item->created_at->toIso8601String(),
            ])
            ->values()
            ->all();

        $payload = [
            'store' => [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
            ],
            'history' => [
                'data' => $formattedRows,
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
                'prev_page_url' => $paginator->previousPageUrl(),
                'next_page_url' => $paginator->nextPageUrl(),
            ],
        ];

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json($payload);
        }

        return Inertia::render('dashboard/stores/gold-price-history', $payload);
    }

    /**
     * Store-side international market gold view (XAU/USD + store-rate DZD equivalents).
     *
     * Visual JSON / Inertia props shape:
     * {
     *   "store": { "id": "...", "name": "...", "slug": "...", "usd_dzd_rate": "245.0000" },
     *   "market": {
     *     "price_usd_per_ounce": "2651.25000000", "quoted_at": "...",
     *     "age_seconds": 30, "is_stale": false,
     *     "usd_per_gram": { "24k": "...", ... }
     *   } | null
     * }
     */
    public function market(Request $request, Store $store): Response|JsonResponse
    {
        Gate::authorize('manage', $store);

        $threshold = (int) config('si3ri.gold_api.staleness_threshold_seconds', 600);
        $snapshot = GoldPriceSnapshot::latestSnapshot();

        $market = null;
        if ($snapshot !== null) {
            $ageSeconds = max(0, (int) $snapshot->quoted_at->diffInSeconds(now()));
            $market = [
                'id' => $snapshot->id,
                'source' => $snapshot->source,
                'price_usd_per_ounce' => (string) $snapshot->price_usd_per_ounce,
                'quoted_at' => $snapshot->quoted_at->toIso8601String(),
                'age_seconds' => $ageSeconds,
                'is_stale' => $ageSeconds > $threshold,
                'usd_per_gram' => GoldMath::allPuritiesUsdPerGram((string) $snapshot->price_usd_per_ounce),
            ];
        }

        $paginator = GoldPriceSnapshot::query()
            ->orderByDesc('quoted_at')
            ->paginate(15)
            ->withQueryString();

        $formattedSnapshots = collect($paginator->items())
            ->map(function (GoldPriceSnapshot $snap): array {
                $ouncePrice = (string) $snap->price_usd_per_ounce;

                return [
                    'id' => $snap->id,
                    'source' => $snap->source,
                    'price_usd_per_ounce' => $ouncePrice,
                    'usd_per_gram_24k' => GoldMath::usdPerGram24k($ouncePrice),
                    'usd_per_gram_18k' => GoldMath::usdPerGramForPurity($ouncePrice, GoldPurity::K18),
                    'quoted_at' => $snap->quoted_at->toIso8601String(),
                ];
            })
            ->values()
            ->all();

        $payload = [
            'store' => [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
                'usd_dzd_rate' => $store->usd_dzd_rate !== null ? (string) $store->usd_dzd_rate : null,
            ],
            'market' => $market,
            'snapshots' => [
                'data' => $formattedSnapshots,
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
                'prev_page_url' => $paginator->previousPageUrl(),
                'next_page_url' => $paginator->nextPageUrl(),
            ],
        ];

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json($payload);
        }

        return Inertia::render('dashboard/stores/market', $payload);
    }
}
