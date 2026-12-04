<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\PriceChangeSource;
use App\Enums\StoreStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\StoreStoreRequest;
use App\Http\Requests\Dashboard\UpdateStoreRequest;
use App\Jobs\RecalculateAutomaticStorePrices;
use App\Models\Store;
use App\Support\GoldMath;
use App\Support\Wilayas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class StoreController extends Controller
{
    /**
     * Create a new jewelry store directly owned by the authenticated user.
     */
    public function store(StoreStoreRequest $request): RedirectResponse|JsonResponse
    {
        $validated = $request->validated();
        $baseSlug = Str::slug((string) $validated['name']);
        $slug = $baseSlug.'-'.Str::lower(Str::random(4));

        $store = Store::query()->create([
            'owner_id' => $request->user()->id,
            'name' => $validated['name'],
            'slug' => $slug,
            'description' => $validated['description'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
            'wilaya_code' => $validated['wilaya_code'],
            'commune_code' => $validated['commune_code'] ?? null,
            'address' => $validated['address'] ?? null,
            'status' => StoreStatus::Pending,
            'is_published' => false,
        ]);

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json(['store' => $this->formatOwnerStore($store)], 201);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Votre bijouterie a été créée et est en attente de vérification.',
        ]);

        return to_route('dashboard.stores.show', $store);
    }

    /**
     * Show a store's dashboard overview (owner/admin only - includes private usd_dzd_rate).
     *
     * Visual JSON / Inertia props shape:
     * {
     *   "store": {
     *     "id": "...", "name": "...", "slug": "...", "description": "...",
     *     "phone": "...", "email": "...", "wilaya_code": "16", "wilaya_name": "Alger",
     *     "address": "...", "status": "active", "is_published": true,
     *     "usd_dzd_rate": "245.0000", "can_be_published": true
     *   },
     *   "stats": { "gold_prices_count": 6, "products_count": 2, "published_products_count": 2 },
     *   "active_subscription": { "id": "...", "plan_name": "...", "ends_at": "..." } | null
     * }
     */
    public function show(Request $request, Store $store): Response|JsonResponse
    {
        Gate::authorize('manage', $store);

        $store->load(['activeSubscription.plan']);

        $promotedProducts = $store->products()
            ->where('is_promoted', true)
            ->with('media')
            ->latest()
            ->limit(10)
            ->get()
            ->map(fn ($p): array => [
                'id' => $p->id,
                'name' => $p->name,
                'slug' => $p->slug,
                'status' => $p->status->value,
                'image_url' => $p->media->first()?->url,
            ])
            ->values()
            ->all();

        $payload = [
            'store' => $this->formatOwnerStore($store),
            'stats' => [
                'gold_prices_count' => $store->goldPrices()->count(),
                'products_count' => $store->products()->count(),
                'published_products_count' => $store->products()->where('status', 'published')->count(),
                'promoted_products_count' => $store->products()->where('is_promoted', true)->count(),
            ],
            'promoted_products' => $promotedProducts,
            'active_subscription' => $store->activeSubscription ? [
                'id' => $store->activeSubscription->id,
                'plan_name' => $store->activeSubscription->plan?->name,
                'starts_at' => $store->activeSubscription->starts_at->toIso8601String(),
                'ends_at' => $store->activeSubscription->ends_at->toIso8601String(),
            ] : null,
        ];

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json($payload);
        }

        return Inertia::render('dashboard/stores/show', $payload);
    }

    /**
     * Update store profile. `is_published` is strictly gated on `status === active`.
     */
    public function update(UpdateStoreRequest $request, Store $store): RedirectResponse|JsonResponse
    {
        Gate::authorize('manage', $store);

        $validated = $request->validated();
        $wantsPublished = (bool) ($validated['is_published'] ?? $store->is_published);

        $logoUrl = $store->logo_url;
        if ($request->boolean('remove_logo')) {
            $logoUrl = null;
        }
        if ($request->hasFile('logo')) {
            $path = $request->file('logo')?->store('stores/logos', 'public');
            if (is_string($path)) {
                $logoUrl = Storage::disk('public')->url($path);
            }
        }

        $coverUrl = $store->cover_url;
        if ($request->boolean('remove_cover')) {
            $coverUrl = null;
        }
        if ($request->hasFile('cover')) {
            $path = $request->file('cover')?->store('stores/covers', 'public');
            if (is_string($path)) {
                $coverUrl = Storage::disk('public')->url($path);
            }
        }

        $store->update([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
            'wilaya_code' => $validated['wilaya_code'],
            'commune_code' => $validated['commune_code'] ?? null,
            'address' => $validated['address'] ?? null,
            'latitude' => array_key_exists('latitude', $validated) && $validated['latitude'] !== null && $validated['latitude'] !== ''
                ? $validated['latitude']
                : null,
            'longitude' => array_key_exists('longitude', $validated) && $validated['longitude'] !== null && $validated['longitude'] !== ''
                ? $validated['longitude']
                : null,
            'logo_url' => $logoUrl,
            'cover_url' => $coverUrl,
            'is_published' => $store->canBePublished() ? $wantsPublished : false,
        ]);

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json(['store' => $this->formatOwnerStore($store->fresh())]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Informations de la bijouterie mises à jour.',
        ]);

        return to_route('dashboard.stores.show', $store);
    }

    /**
     * Update the store's private USD/DZD exchange rate and immediately recalculate automatic prices.
     */
    public function updateExchangeRate(Request $request, Store $store): RedirectResponse|JsonResponse
    {
        Gate::authorize('manage', $store);

        $validated = $request->validate([
            'usd_dzd_rate' => ['required', 'numeric', 'min:1', 'max:99999'],
        ]);

        $normalizedRate = GoldMath::normalize((string) $validated['usd_dzd_rate'], 4);

        $store->update([
            'usd_dzd_rate' => $normalizedRate,
        ]);

        RecalculateAutomaticStorePrices::dispatchSync(
            snapshotId: null,
            storeId: $store->id,
            changeSource: PriceChangeSource::ExchangeRateUpdate,
            changedBy: $request->user()->id,
        );

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json([
                'usd_dzd_rate' => $normalizedRate,
                'recalculated' => true,
            ]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Taux USD/DZD mis à jour et tarifs automatiques recalculés.',
        ]);

        return to_route('dashboard.stores.gold-prices.index', $store);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatOwnerStore(Store $store): array
    {
        return [
            'id' => $store->id,
            'name' => $store->name,
            'slug' => $store->slug,
            'description' => $store->description,
            'phone' => $store->phone,
            'email' => $store->email,
            'wilaya_code' => $store->wilaya_code,
            'wilaya_name' => Wilayas::name($store->wilaya_code),
            'commune_code' => $store->commune_code,
            'address' => $store->address,
            'latitude' => $store->latitude !== null ? (string) $store->latitude : null,
            'longitude' => $store->longitude !== null ? (string) $store->longitude : null,
            'logo_url' => $store->logo_url,
            'cover_url' => $store->cover_url,
            'status' => $store->status->value,
            'status_label' => $store->status->label(),
            'verified_at' => $store->verified_at?->toIso8601String(),
            'is_published' => $store->is_published,
            'can_be_published' => $store->canBePublished(),
            'usd_dzd_rate' => $store->usd_dzd_rate !== null ? (string) $store->usd_dzd_rate : null,
        ];
    }
}
