<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\GoldPriceSnapshot;
use App\Models\Store;
use App\Support\Wilayas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Jeweler dashboard home - lists user's owned stores directly (no organizations).
     *
     * Visual JSON / Inertia props shape:
     * {
     *   "stores": [
     *     {
     *       "id": "...", "name": "...", "slug": "...", "wilaya_code": "16", "wilaya_name": "Alger",
     *       "status": "active", "is_published": true, "gold_prices_count": 6, "products_count": 2,
     *       "active_subscription": { "plan_name": "Pro", "ends_at": "..." } | null
     *     }
     *   ],
     *   "latest_spot": { "price_usd_per_ounce": "2651.25000000", "quoted_at": "..." } | null
     * }
     */
    public function index(Request $request): Response|JsonResponse
    {
        $user = $request->user();

        $stores = $user->stores()
            ->with(['activeSubscription.plan'])
            ->withCount(['goldPrices', 'products'])
            ->latest()
            ->get()
            ->map(fn (Store $store): array => [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
                'wilaya_code' => $store->wilaya_code,
                'wilaya_name' => Wilayas::name($store->wilaya_code),
                'status' => $store->status->value,
                'status_label' => $store->status->label(),
                'is_published' => $store->is_published,
                'verified_at' => $store->verified_at?->toIso8601String(),
                'gold_prices_count' => $store->gold_prices_count,
                'products_count' => $store->products_count,
                'active_subscription' => $store->activeSubscription ? [
                    'id' => $store->activeSubscription->id,
                    'plan_name' => $store->activeSubscription->plan?->name,
                    'ends_at' => $store->activeSubscription->ends_at->toIso8601String(),
                ] : null,
            ])
            ->values()
            ->all();

        $snapshot = GoldPriceSnapshot::latestSnapshot();

        $payload = [
            'stores' => $stores,
            'latest_spot' => $snapshot ? [
                'price_usd_per_ounce' => (string) $snapshot->price_usd_per_ounce,
                'quoted_at' => $snapshot->quoted_at->toIso8601String(),
            ] : null,
        ];

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json($payload);
        }

        return Inertia::render('dashboard/index', $payload);
    }
}
