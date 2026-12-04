<?php

namespace App\Http\Controllers;

use App\Enums\GoldDirection;
use App\Enums\GoldOrigin;
use App\Enums\GoldPurity;
use App\Enums\ProductStatus;
use App\Enums\StoreStatus;
use App\Models\GoldPriceSnapshot;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\ProductView;
use App\Models\Store;
use App\Models\StoreGoldPrice;
use App\Models\SubscriptionPlan;
use App\Support\GoldMath;
use App\Support\Wilayas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PublicPageController extends Controller
{
    /**
     * Marketing homepage (`/`).
     *
     * Visual JSON / Inertia props shape:
     * {
     *   "market": { "price_usd_per_ounce": "...", "quoted_at": "...", "is_stale": false, "usd_per_gram": { ... } } | null,
     *   "featured_prices": [ { "id": "...", "purity": "18k", "origin": "algerian", "direction": "sell", "current_price_dzd": "...", "store": { ... } } ],
     *   "featured_products": [ { "id": "...", "name": "...", "slug": "...", "purity": "18k", "computed_price_dzd": "...", "store": { ... }, "image_url": "..." } ],
     *   "stats": { "stores_count": 12, "products_count": 48 }
     * }
     */
    public function home(Request $request): Response|JsonResponse
    {
        $featuredPrices = StoreGoldPrice::query()
            ->with(['store:id,name,slug,wilaya_code,verified_at,status,is_published'])
            ->where('is_published', true)
            ->where('direction', GoldDirection::Sell)
            ->whereNotNull('current_price_dzd')
            ->whereHas('store', fn ($q) => $q->publiclyVisible())
            ->orderBy('current_price_dzd')
            ->limit(6)
            ->get()
            ->map(fn (StoreGoldPrice $row): array => [
                'id' => $row->id,
                'purity' => $row->purity->value,
                'origin' => $row->origin->value,
                'direction' => $row->direction->value,
                'current_price_dzd' => (string) $row->current_price_dzd,
                'updated_at' => $row->updated_at?->toIso8601String(),
                'store' => [
                    'name' => $row->store?->name,
                    'slug' => $row->store?->slug,
                    'wilaya_code' => $row->store?->wilaya_code,
                    'wilaya_name' => Wilayas::name($row->store?->wilaya_code),
                ],
            ])
            ->values()
            ->all();

        $featuredProducts = Product::query()
            ->with(['store' => fn ($q) => $q->select(['id', 'name', 'slug', 'wilaya_code', 'status', 'is_published'])->with('goldPrices'), 'category:id,name_fr', 'media'])
            ->where('status', ProductStatus::Published)
            ->where('is_available', true)
            ->whereHas('store', fn ($q) => $q->publiclyVisible())
            ->latest()
            ->limit(6)
            ->get()
            ->map(fn (Product $p): array => $this->formatPublicProduct($p))
            ->values()
            ->all();

        $payload = [
            'market' => $this->marketPayload(),
            'featured_prices' => $featuredPrices,
            'featured_products' => $featuredProducts,
            'stats' => [
                'stores_count' => Store::query()->publiclyVisible()->count(),
                'products_count' => Product::query()
                    ->where('status', ProductStatus::Published)
                    ->whereHas('store', fn ($q) => $q->publiclyVisible())
                    ->count(),
            ],
        ];

        return $this->respond($request, 'public/home', $payload);
    }

    /**
     * Live international gold tracker (`/gold`).
     */
    public function gold(Request $request): Response|JsonResponse
    {
        return $this->respond($request, 'public/gold', [
            'market' => $this->marketPayload(),
        ]);
    }

    /**
     * Historical XAU/USD chart page (`/gold/history`).
     */
    public function goldHistory(Request $request): Response|JsonResponse
    {
        return $this->respond($request, 'public/gold-history', [
            'market' => $this->marketPayload(),
        ]);
    }

    /**
     * Algerian jeweler gold price comparator (`/gold/prices`).
     */
    public function goldPrices(Request $request): Response|JsonResponse
    {
        return $this->respond($request, 'public/gold-prices', [
            'market' => $this->marketPayload(),
            'initial_filters' => [
                'wilaya_code' => $request->string('wilaya_code')->toString(),
                'purity' => $request->string('purity', '18k')->toString(),
                'origin' => $request->string('origin')->toString(),
                'direction' => $request->string('direction', 'sell')->toString(),
            ],
        ]);
    }

    /**
     * Exact decimal gold value calculator (`/gold/calculator`).
     */
    public function goldCalculator(Request $request): Response|JsonResponse
    {
        return $this->respond($request, 'public/gold-calculator', [
            'market' => $this->marketPayload(),
        ]);
    }

    /**
     * Public jewelry marketplace (`/marketplace`).
     */
    public function marketplace(Request $request): Response|JsonResponse
    {
        $wilaya = $request->string('wilaya_code')->toString();
        $category = $request->string('category')->toString();
        $purity = $request->string('purity')->toString();
        $origin = $request->string('origin')->toString();
        $search = $request->string('q')->toString();

        $query = Product::query()
            ->with([
                'store' => fn ($q) => $q->select(['id', 'name', 'slug', 'wilaya_code', 'phone', 'status', 'is_published'])->with('goldPrices'),
                'category:id,name_fr,slug',
                'media',
            ])
            ->where('status', ProductStatus::Published)
            ->where('is_available', true)
            ->whereHas('store', function ($storeQuery) use ($wilaya): void {
                $storeQuery->publiclyVisible();
                if ($wilaya !== '') {
                    $storeQuery->where('wilaya_code', $wilaya);
                }
            });

        if ($category !== '') {
            $query->whereHas('category', fn ($q) => $q->where('slug', $category));
        }

        if ($purity !== '' && GoldPurity::tryFrom($purity) !== null) {
            $query->where('purity', $purity);
        }

        if ($origin !== '' && GoldOrigin::tryFrom($origin) !== null) {
            $query->where('origin', $origin);
        }

        if ($search !== '') {
            $query->where('name', 'like', "%{$search}%");
        }

        $products = $query->latest()->limit(60)->get()
            ->map(fn (Product $p): array => $this->formatPublicProduct($p))
            ->values()
            ->all();

        $categories = ProductCategory::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get(['id', 'name_fr', 'slug'])
            ->toArray();

        return $this->respond($request, 'public/marketplace', [
            'products' => $products,
            'categories' => $categories,
            'filters' => [
                'wilaya_code' => $wilaya,
                'category' => $category,
                'purity' => $purity,
                'origin' => $origin,
                'q' => $search,
            ],
        ]);
    }

    /**
     * Single product details (`/marketplace/{product:slug}`).
     */
    public function product(Request $request, Product $product): Response|JsonResponse
    {
        $product->load([
            'store' => fn ($q) => $q->select(['id', 'owner_id', 'name', 'slug', 'wilaya_code', 'phone', 'address', 'status', 'is_published', 'verified_at'])->with('goldPrices'),
            'category:id,name_fr,slug',
            'media',
        ]);

        $canPreview = $request->user() !== null
            && $product->store !== null
            && ($product->store->owner_id === $request->user()->id || $request->user()->isAdmin());

        $isPublic = $product->status === ProductStatus::Published
            && $product->store !== null
            && $product->store->status === StoreStatus::Active
            && $product->store->is_published;

        abort_unless($isPublic || $canPreview, 404);

        if ($isPublic && ! $canPreview && ! $request->wantsJson()) {
            $ip = $request->ip() ?? '0.0.0.0';
            $ua = substr((string) $request->userAgent(), 0, 512);
            $visitorHash = hash('sha256', $ip.'|'.$ua);

            $recentlyViewed = ProductView::query()
                ->where('product_id', $product->id)
                ->where('visitor_hash', $visitorHash)
                ->where('viewed_at', '>=', now()->subMinutes(30))
                ->exists();

            if (! $recentlyViewed) {
                ProductView::query()->create([
                    'product_id' => $product->id,
                    'visitor_hash' => $visitorHash,
                    'ip_address' => $ip,
                    'user_agent' => $ua !== '' ? $ua : null,
                    'viewed_at' => now(),
                ]);
            }
        }

        return $this->respond($request, 'public/product', [
            'is_preview' => ! $isPublic,
            'manage_url' => $canPreview
                ? route('dashboard.stores.products.index', $product->store_id)
                : null,
            'product' => [
                ...$this->formatPublicProduct($product),
                'description' => $product->description,
                'craftsmanship_fee_dzd' => (string) $product->craftsmanship_fee_dzd,
                'media' => $product->media->map(fn ($m): array => [
                    'id' => $m->id,
                    'url' => $m->url,
                    'type' => $m->type->value,
                ])->values()->all(),
            ],
        ]);
    }

    /**
     * Verified jeweler directory (`/stores`).
     */
    public function stores(Request $request): Response|JsonResponse
    {
        $wilaya = $request->string('wilaya_code')->toString();

        $query = Store::query()
            ->publiclyVisible()
            ->select(['id', 'name', 'slug', 'description', 'wilaya_code', 'address', 'phone', 'logo_url', 'verified_at'])
            ->withCount([
                'goldPrices' => fn ($q) => $q->where('is_published', true),
                'products' => fn ($q) => $q->where('status', ProductStatus::Published),
            ]);

        if ($wilaya !== '') {
            $query->where('wilaya_code', $wilaya);
        }

        $stores = $query->orderBy('name')->limit(60)->get()
            ->map(fn (Store $s): array => [
                'id' => $s->id,
                'name' => $s->name,
                'slug' => $s->slug,
                'description' => $s->description,
                'wilaya_code' => $s->wilaya_code,
                'wilaya_name' => Wilayas::name($s->wilaya_code),
                'address' => $s->address,
                'phone' => $s->phone,
                'logo_url' => $s->logo_url,
                'verified_at' => $s->verified_at?->toIso8601String(),
                'gold_prices_count' => $s->gold_prices_count,
                'products_count' => $s->products_count,
            ])
            ->values()
            ->all();

        return $this->respond($request, 'public/stores', [
            'stores' => $stores,
            'filters' => [
                'wilaya_code' => $wilaya,
            ],
        ]);
    }

    /**
     * Public jeweler storefront (`/stores/{store:slug}`) - strictly NEVER exposes usd_dzd_rate.
     */
    public function store(Request $request, Store $store): Response|JsonResponse
    {
        $canPreview = $request->user() !== null
            && ($store->owner_id === $request->user()->id || $request->user()->isAdmin());

        abort_unless(($store->status === StoreStatus::Active && $store->is_published) || $canPreview, 404);

        $store->load([
            'goldPrices' => fn ($q) => $q->where('is_published', true)->whereNotNull('current_price_dzd')->orderBy('purity'),
            'products' => fn ($q) => $q->where('status', ProductStatus::Published)->where('is_available', true)->with(['category:id,name_fr', 'media'])->latest(),
        ]);

        $products = $store->products->map(function (Product $p) use ($store): array {
            $p->setRelation('store', $store);

            return $this->formatPublicProduct($p);
        })->values()->all();

        return $this->respond($request, 'public/store', [
            'store' => [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
                'description' => $store->description,
                'wilaya_code' => $store->wilaya_code,
                'wilaya_name' => Wilayas::name($store->wilaya_code),
                'address' => $store->address,
                'phone' => $store->phone,
                'email' => $store->email,
                'logo_url' => $store->logo_url,
                'verified_at' => $store->verified_at?->toIso8601String(),
            ],
            'gold_prices' => $store->goldPrices->map(fn (StoreGoldPrice $row): array => [
                'id' => $row->id,
                'purity' => $row->purity->value,
                'origin' => $row->origin->value,
                'direction' => $row->direction->value,
                'current_price_dzd' => (string) $row->current_price_dzd,
                'updated_at' => $row->updated_at?->toIso8601String(),
            ])->values()->all(),
            'products' => $products,
        ]);
    }

    /**
     * Full-screen glass-door / TV display board for a verified store (`/stores/{store:slug}/display`).
     * Never exposes usd_dzd_rate.
     *
     * Visual JSON / Inertia props shape:
     * {
     *   "store": { "id": "...", "name": "...", "slug": "...", "wilaya_code": "16", "wilaya_name": "Alger", "phone": "...", "address": "..." },
     *   "gold_prices": [ { "id": "...", "purity": "18k", "origin": "algerian", "direction": "sell", "current_price_dzd": "16800.00", "updated_at": "..." } ],
     *   "market": { "price_usd_per_ounce": "...", "quoted_at": "..." } | null,
     *   "refreshed_at": "..."
     * }
     */
    public function storeDisplay(Request $request, Store $store): Response|JsonResponse
    {
        $canPreview = $request->user() !== null
            && ($store->owner_id === $request->user()->id || $request->user()->isAdmin());

        abort_unless(($store->status === StoreStatus::Active && $store->is_published) || $canPreview, 404);

        $store->load([
            'goldPrices' => fn ($q) => $q
                ->where('is_published', true)
                ->whereNotNull('current_price_dzd')
                ->orderBy('direction')
                ->orderBy('purity')
                ->orderBy('origin'),
        ]);

        return $this->respond($request, 'public/store-display', [
            'store' => [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
                'wilaya_code' => $store->wilaya_code,
                'wilaya_name' => Wilayas::name($store->wilaya_code),
                'address' => $store->address,
                'phone' => $store->phone,
            ],
            'gold_prices' => $store->goldPrices->map(fn (StoreGoldPrice $row): array => [
                'id' => $row->id,
                'purity' => $row->purity->value,
                'origin' => $row->origin->value,
                'direction' => $row->direction->value,
                'current_price_dzd' => (string) $row->current_price_dzd,
                'updated_at' => $row->updated_at?->toIso8601String(),
            ])->values()->all(),
            'market' => $this->marketPayload(),
            'refreshed_at' => now()->toIso8601String(),
        ]);
    }

    /**
     * Subscription pricing page (`/pricing`).
     */
    public function pricing(Request $request): Response|JsonResponse
    {
        $plans = SubscriptionPlan::query()
            ->where('is_active', true)
            ->orderBy('price_dzd')
            ->get()
            ->map(fn (SubscriptionPlan $plan): array => [
                'id' => $plan->id,
                'name' => $plan->name,
                'slug' => $plan->slug,
                'price_dzd' => (string) $plan->price_dzd,
                'duration_days' => $plan->duration_days,
                'features' => $plan->features ?? [],
            ])
            ->values()
            ->all();

        return $this->respond($request, 'public/pricing', [
            'plans' => $plans,
        ]);
    }

    /**
     * Jeweler onboarding marketing page (`/for-jewelers`).
     */
    public function forJewelers(Request $request): Response|JsonResponse
    {
        return $this->respond($request, 'public/for-jewelers', [
            'market' => $this->marketPayload(),
        ]);
    }

    /**
     * @return array<string, mixed>|null
     */
    private function marketPayload(): ?array
    {
        $threshold = (int) config('si3ri.gold_api.staleness_threshold_seconds', 300);
        $snapshot = GoldPriceSnapshot::latestSnapshot();

        if ($snapshot === null) {
            return null;
        }

        $ageSeconds = max(0, (int) $snapshot->quoted_at->diffInSeconds(now()));

        return [
            'id' => $snapshot->id,
            'source' => $snapshot->source,
            'price_usd_per_ounce' => (string) $snapshot->price_usd_per_ounce,
            'quoted_at' => $snapshot->quoted_at->toIso8601String(),
            'age_seconds' => $ageSeconds,
            'is_stale' => $ageSeconds > $threshold,
            'usd_per_gram' => GoldMath::allPuritiesUsdPerGram((string) $snapshot->price_usd_per_ounce),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatPublicProduct(Product $product): array
    {
        return [
            'id' => $product->id,
            'name' => $product->name,
            'slug' => $product->slug,
            'category_name' => $product->category?->name_fr,
            'purity' => $product->purity?->value,
            'origin' => $product->origin->value,
            'weight_grams' => $product->weight_grams !== null ? (string) $product->weight_grams : null,
            'pricing_mode' => $product->pricing_mode->value,
            'computed_price_dzd' => $product->computedPriceDzd(),
            'is_available' => $product->is_available,
            'image_url' => $product->media->first()?->url,
            'store' => [
                'name' => $product->store?->name,
                'slug' => $product->store?->slug,
                'wilaya_code' => $product->store?->wilaya_code,
                'wilaya_name' => Wilayas::name($product->store?->wilaya_code),
                'phone' => $product->store?->phone,
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function respond(Request $request, string $component, array $payload): Response|JsonResponse
    {
        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json($payload);
        }

        return Inertia::render($component, $payload);
    }
}
