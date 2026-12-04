<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\MediaType;
use App\Enums\ProductPricingMode;
use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\UpsertProductRequest;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\ProductView;
use App\Models\Store;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class StoreProductController extends Controller
{
    /**
     * List all products for a store.
     *
     * Visual JSON / Inertia props shape:
     * {
     *   "store": { "id": "...", "name": "...", "slug": "..." },
     *   "categories": [ { "id": "...", "name_fr": "Bagues", "slug": "bagues" } ],
     *   "products": [
     *     {
     *       "id": "...", "name": "...", "slug": "...", "category_id": "...", "category_name": "Bagues",
     *       "purity": "18k", "origin": "italian", "weight_grams": "4.2500",
     *       "pricing_mode": "weight_based", "fixed_price_dzd": null, "craftsmanship_fee_dzd": "9500.00",
     *       "computed_price_dzd": "80437.94", "status": "published", "is_available": true,
     *       "media": [ { "id": "...", "url": "...", "type": "image", "sort_order": 0 } ]
     *     }
     *   ]
     * }
     */
    public function index(Request $request, Store $store): Response|JsonResponse
    {
        Gate::authorize('manage', $store);

        $store->load('goldPrices');

        $products = $store->products()
            ->with(['category:id,name_fr,slug', 'media'])
            ->withCount('views')
            ->latest()
            ->get();

        $uniqueCounts = ProductView::query()
            ->whereIn('product_id', $products->pluck('id'))
            ->selectRaw('product_id, COUNT(DISTINCT visitor_hash) as unique_visitors_count')
            ->groupBy('product_id')
            ->pluck('unique_visitors_count', 'product_id');

        $formattedProducts = $products->map(function (Product $product) use ($store, $uniqueCounts): array {
            $product->setRelation('store', $store);

            return [
                'id' => $product->id,
                'name' => $product->name,
                'slug' => $product->slug,
                'description' => $product->description,
                'category_id' => $product->category_id,
                'category_name' => $product->category?->name_fr,
                'purity' => $product->purity?->value,
                'origin' => $product->origin->value,
                'weight_grams' => $product->weight_grams !== null ? (string) $product->weight_grams : null,
                'pricing_mode' => $product->pricing_mode->value,
                'fixed_price_dzd' => $product->fixed_price_dzd !== null ? (string) $product->fixed_price_dzd : null,
                'craftsmanship_fee_dzd' => (string) $product->craftsmanship_fee_dzd,
                'computed_price_dzd' => $product->computedPriceDzd(),
                'status' => $product->status->value,
                'is_available' => $product->is_available,
                'is_promoted' => $product->is_promoted,
                'views_count' => (int) ($product->views_count ?? 0),
                'unique_visitors_count' => (int) ($uniqueCounts[$product->id] ?? 0),
                'media' => $product->media->map(fn ($m): array => [
                    'id' => $m->id,
                    'url' => $m->url,
                    'type' => $m->type->value,
                    'sort_order' => $m->sort_order,
                ])->values()->all(),
            ];
        })
            ->values()
            ->all();

        $viewHistory = ProductView::query()
            ->with('product:id,name,slug')
            ->whereIn('product_id', $products->pluck('id'))
            ->latest('viewed_at')
            ->limit(50)
            ->get()
            ->map(fn (ProductView $view): array => [
                'id' => $view->id,
                'product_name' => $view->product?->name,
                'product_slug' => $view->product?->slug,
                'visitor_ref' => substr($view->visitor_hash, 0, 8),
                'ip_address' => $view->ip_address,
                'viewed_at' => $view->viewed_at->toIso8601String(),
            ])
            ->values()
            ->all();

        $categories = ProductCategory::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get(['id', 'name_fr', 'slug'])
            ->toArray();

        $payload = [
            'store' => [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
            ],
            'categories' => $categories,
            'products' => $formattedProducts,
            'view_history' => $viewHistory,
            'view_stats' => [
                'total_views' => (int) $products->sum('views_count'),
                'total_unique_visitors' => (int) ProductView::query()
                    ->whereIn('product_id', $products->pluck('id'))
                    ->distinct('visitor_hash')
                    ->count('visitor_hash'),
            ],
        ];

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json($payload);
        }

        return Inertia::render('dashboard/stores/products', $payload);
    }

    public function store(UpsertProductRequest $request, Store $store): RedirectResponse|JsonResponse
    {
        Gate::authorize('manage', $store);

        $validated = $request->validated();
        $mode = ProductPricingMode::from((string) $validated['pricing_mode']);

        $product = $store->products()->create([
            'category_id' => $validated['category_id'] ?? null,
            'name' => $validated['name'],
            'slug' => Str::slug((string) $validated['name']).'-'.Str::lower(Str::random(5)),
            'description' => $validated['description'] ?? null,
            'purity' => $validated['purity'] ?? null,
            'origin' => $validated['origin'],
            'weight_grams' => $validated['weight_grams'] ?? null,
            'pricing_mode' => $mode,
            'fixed_price_dzd' => $mode === ProductPricingMode::Fixed ? ($validated['fixed_price_dzd'] ?? null) : null,
            'craftsmanship_fee_dzd' => $validated['craftsmanship_fee_dzd'] ?? '0',
            'status' => $validated['status'],
            'is_available' => (bool) ($validated['is_available'] ?? true),
            'is_promoted' => (bool) ($validated['is_promoted'] ?? false),
        ]);

        $this->syncMedia($product, $request);

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json(['product_id' => $product->id], 201);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Bijou enregistré - voici son aperçu.',
        ]);

        return to_route('marketplace.show', $product->slug);
    }

    public function update(UpsertProductRequest $request, Store $store, Product $product): RedirectResponse|JsonResponse
    {
        Gate::authorize('manage', $store);
        abort_unless($product->store_id === $store->id, 404);

        $validated = $request->validated();
        $mode = ProductPricingMode::from((string) $validated['pricing_mode']);

        $product->update([
            'category_id' => $validated['category_id'] ?? null,
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'purity' => $validated['purity'] ?? null,
            'origin' => $validated['origin'],
            'weight_grams' => $validated['weight_grams'] ?? null,
            'pricing_mode' => $mode,
            'fixed_price_dzd' => $mode === ProductPricingMode::Fixed ? ($validated['fixed_price_dzd'] ?? null) : null,
            'craftsmanship_fee_dzd' => $validated['craftsmanship_fee_dzd'] ?? '0',
            'status' => $validated['status'],
            'is_available' => (bool) ($validated['is_available'] ?? true),
            'is_promoted' => array_key_exists('is_promoted', $validated)
                ? (bool) $validated['is_promoted']
                : $product->is_promoted,
        ]);

        if ($request->has('media_urls') || $request->hasFile('images') || $request->boolean('sync_media')) {
            $this->syncMedia($product, $request);
        }

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json(['product_id' => $product->id]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Bijou mis à jour.',
        ]);

        return to_route('dashboard.stores.products.edit', [$store, $product]);
    }

    /**
     * Show a single product's edit page, media manager, and visitor history.
     *
     * Visual JSON / Inertia props shape:
     * {
     *   "store": { "id": "...", "name": "...", "slug": "..." },
     *   "categories": [ ... ],
     *   "product": { ... "views_count": 12, "unique_visitors_count": 8, "media": [...] },
     *   "views": [ { "id": 1, "visitor_ref": "a1b2c3d4", "ip_address": "...", "user_agent": "...", "viewed_at": "..." } ]
     * }
     */
    public function edit(Request $request, Store $store, Product $product): Response|JsonResponse
    {
        Gate::authorize('manage', $store);
        abort_unless($product->store_id === $store->id, 404);

        $store->load('goldPrices');
        $product->load(['category:id,name_fr,slug', 'media']);
        $product->setRelation('store', $store);

        $viewsCount = $product->views()->count();
        $uniqueVisitorsCount = (int) $product->views()->distinct('visitor_hash')->count('visitor_hash');

        $views = $product->views()
            ->latest('viewed_at')
            ->limit(100)
            ->get()
            ->map(fn (ProductView $view): array => [
                'id' => $view->id,
                'visitor_ref' => substr($view->visitor_hash, 0, 8),
                'ip_address' => $view->ip_address,
                'user_agent' => $view->user_agent,
                'viewed_at' => $view->viewed_at->toIso8601String(),
            ])
            ->values()
            ->all();

        $categories = ProductCategory::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get(['id', 'name_fr', 'slug'])
            ->toArray();

        $payload = [
            'store' => [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
            ],
            'categories' => $categories,
            'product' => [
                'id' => $product->id,
                'name' => $product->name,
                'slug' => $product->slug,
                'description' => $product->description,
                'category_id' => $product->category_id,
                'category_name' => $product->category?->name_fr,
                'purity' => $product->purity?->value,
                'origin' => $product->origin->value,
                'weight_grams' => $product->weight_grams !== null ? (string) $product->weight_grams : null,
                'pricing_mode' => $product->pricing_mode->value,
                'fixed_price_dzd' => $product->fixed_price_dzd !== null ? (string) $product->fixed_price_dzd : null,
                'craftsmanship_fee_dzd' => (string) $product->craftsmanship_fee_dzd,
                'computed_price_dzd' => $product->computedPriceDzd(),
                'status' => $product->status->value,
                'is_available' => $product->is_available,
                'is_promoted' => $product->is_promoted,
                'views_count' => $viewsCount,
                'unique_visitors_count' => $uniqueVisitorsCount,
                'media' => $product->media->map(fn ($m): array => [
                    'id' => $m->id,
                    'url' => $m->url,
                    'type' => $m->type->value,
                    'sort_order' => $m->sort_order,
                ])->values()->all(),
            ],
            'views' => $views,
        ];

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json($payload);
        }

        return Inertia::render('dashboard/stores/product-edit', $payload);
    }

    public function destroy(Request $request, Store $store, Product $product): RedirectResponse|JsonResponse
    {
        Gate::authorize('manage', $store);
        abort_unless($product->store_id === $store->id, 404);

        $product->delete();

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json(['deleted' => true]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Bijou supprimé.',
        ]);

        return to_route('dashboard.stores.products.index', $store);
    }

    private function syncMedia(Product $product, UpsertProductRequest $request): void
    {
        $urls = [];

        foreach ((array) $request->input('media_urls', []) as $url) {
            if (is_string($url) && trim($url) !== '') {
                $urls[] = trim($url);
            }
        }

        $uploaded = $request->file('images', []);
        if (is_array($uploaded)) {
            foreach ($uploaded as $file) {
                $path = $file->store('products', 'public');
                if (is_string($path)) {
                    $urls[] = Storage::disk('public')->url($path);
                }
            }
        }

        $product->media()->delete();

        foreach ($urls as $index => $url) {
            $product->media()->create([
                'type' => MediaType::Image,
                'url' => $url,
                'sort_order' => $index,
            ]);
        }
    }
}
