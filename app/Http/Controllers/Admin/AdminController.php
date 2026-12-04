<?php

namespace App\Http\Controllers\Admin;

use App\Enums\PaymentEventSource;
use App\Enums\StoreStatus;
use App\Http\Controllers\Controller;
use App\Jobs\SyncMarketGoldPrice;
use App\Models\GoldPriceSnapshot;
use App\Models\Payment;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\Store;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Support\GoldHistoryImporter;
use App\Support\SofizPay;
use App\Support\Wilayas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AdminController extends Controller
{
    /**
     * Admin console overview (`/admin`).
     *
     * Visual JSON / Inertia props shape:
     * {
     *   "stats": { "users_count": 5, "stores_count": 3, "pending_stores_count": 1, "products_count": 10, "snapshots_count": 20 },
     *   "latest_snapshot": { "id": 1, "price_usd_per_ounce": "...", "quoted_at": "..." } | null,
     *   "stores": [ { "id": "...", "name": "...", "slug": "...", "owner_name": "...", "wilaya_name": "...", "status": "pending", "is_published": false } ],
     *   "payments": [ { "id": "...", "store_name": "...", "amount_dzd": "...", "status": "pending", "provider_transaction_id": "...", "created_at": "..." } ],
     *   "categories": [ ... ],
     *   "plans": [ ... ]
     * }
     */
    public function index(Request $request): Response|JsonResponse
    {
        $snapshot = GoldPriceSnapshot::latestSnapshot();

        $stores = Store::query()
            ->with('owner:id,first_name,last_name,email')
            ->latest()
            ->limit(100)
            ->get()
            ->map(fn (Store $store): array => [
                'id' => $store->id,
                'name' => $store->name,
                'slug' => $store->slug,
                'owner_name' => $store->owner?->name,
                'owner_email' => $store->owner?->email,
                'wilaya_code' => $store->wilaya_code,
                'wilaya_name' => Wilayas::name($store->wilaya_code),
                'status' => $store->status->value,
                'status_label' => $store->status->label(),
                'is_published' => $store->is_published,
                'verified_at' => $store->verified_at?->toIso8601String(),
                'created_at' => $store->created_at?->toIso8601String(),
            ])
            ->values()
            ->all();

        $payments = Payment::query()
            ->with(['invoice.store:id,name', 'invoice.plan:id,name'])
            ->latest()
            ->limit(50)
            ->get()
            ->map(fn (Payment $payment): array => [
                'id' => $payment->id,
                'store_name' => $payment->invoice?->store?->name,
                'plan_name' => $payment->invoice?->plan?->name,
                'amount_dzd' => (string) $payment->amount_dzd,
                'status' => $payment->status->value,
                'provider_transaction_id' => $payment->provider_transaction_id,
                'created_at' => $payment->created_at?->toIso8601String(),
            ])
            ->values()
            ->all();

        $payload = [
            'stats' => [
                'users_count' => User::query()->count(),
                'stores_count' => Store::query()->count(),
                'pending_stores_count' => Store::query()->where('status', StoreStatus::Pending)->count(),
                'products_count' => Product::query()->count(),
                'snapshots_count' => GoldPriceSnapshot::query()->count(),
            ],
            'latest_snapshot' => $snapshot ? [
                'id' => $snapshot->id,
                'price_usd_per_ounce' => (string) $snapshot->price_usd_per_ounce,
                'quoted_at' => $snapshot->quoted_at->toIso8601String(),
            ] : null,
            'stores' => $stores,
            'payments' => $payments,
            'categories' => ProductCategory::query()->orderBy('sort_order')->get(['id', 'name_fr', 'name_ar', 'slug', 'is_active'])->toArray(),
            'plans' => SubscriptionPlan::query()->orderBy('price_dzd')->get(['id', 'name', 'slug', 'price_dzd', 'duration_days', 'is_active'])->toArray(),
        ];

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json($payload);
        }

        return Inertia::render('admin/index', $payload);
    }

    public function updateStoreStatus(Request $request, Store $store): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::enum(StoreStatus::class)],
        ]);

        $newStatus = StoreStatus::from((string) $validated['status']);

        $store->update([
            'status' => $newStatus,
            'verified_at' => $newStatus === StoreStatus::Active ? ($store->verified_at ?? now()) : $store->verified_at,
            'is_published' => $newStatus === StoreStatus::Active ? true : false,
        ]);

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json([
                'store_id' => $store->id,
                'status' => $newStatus->value,
                'is_published' => $store->is_published,
            ]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Statut de « {$store->name} » mis à jour ({$newStatus->label()}).",
        ]);

        return to_route('admin.index');
    }

    public function syncGoldNow(Request $request): RedirectResponse|JsonResponse
    {
        SyncMarketGoldPrice::dispatchSync();

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json(['synced' => true]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Synchronisation XAU/USD exécutée.',
        ]);

        return to_route('admin.index');
    }

    public function importGoldHistory(Request $request): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'symbol' => ['nullable', 'string', 'max:16'],
            'days' => ['nullable', 'integer', 'min:1', 'max:3650'],
            'start_timestamp' => ['nullable', 'integer', 'min:0'],
            'end_timestamp' => ['nullable', 'integer', 'min:0'],
            'group_by' => ['nullable', 'string', Rule::in(GoldHistoryImporter::ALLOWED_GROUP_BY)],
            'aggregation' => ['nullable', 'string', Rule::in(GoldHistoryImporter::ALLOWED_AGGREGATIONS)],
            'order_by' => ['nullable', 'string', Rule::in(GoldHistoryImporter::ALLOWED_ORDER_BY)],
        ]);

        $now = now()->utc();
        $endTimestamp = isset($validated['end_timestamp'])
            ? (int) $validated['end_timestamp']
            : $now->getTimestamp();

        $days = (int) ($validated['days'] ?? 90);
        $startTimestamp = isset($validated['start_timestamp'])
            ? (int) $validated['start_timestamp']
            : $now->copy()->subDays($days)->getTimestamp();

        if ($endTimestamp < $startTimestamp) {
            throw ValidationException::withMessages([
                'end_timestamp' => 'end_timestamp must be greater than or equal to start_timestamp.',
            ]);
        }

        $result = GoldHistoryImporter::import(
            startTimestamp: $startTimestamp,
            endTimestamp: $endTimestamp,
            symbol: (string) ($validated['symbol'] ?? 'XAU'),
            groupBy: (string) ($validated['group_by'] ?? 'day'),
            aggregation: (string) ($validated['aggregation'] ?? 'max'),
            orderBy: (string) ($validated['order_by'] ?? 'asc'),
        );

        if (! $result['ok']) {
            if ($request->wantsJson() && ! $request->header('X-Inertia')) {
                return response()->json($result, 422);
            }

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $result['error'] ?? "Échec de l'importation de l'historique XAU/USD.",
            ]);

            return to_route('admin.index');
        }

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json($result);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Historique XAU/USD importé : {$result['created']} ajoutés, {$result['skipped']} ignorés.",
        ]);

        return to_route('admin.index');
    }

    public function reconcilePayment(Request $request, Payment $payment): RedirectResponse|JsonResponse
    {
        $statusPayload = SofizPay::fetchTransactionStatus($payment);

        if ($statusPayload !== null) {
            SofizPay::processPaymentUpdate($payment, PaymentEventSource::Manual, $statusPayload);
        }

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json([
                'payment_id' => $payment->id,
                'status' => $payment->fresh()->status->value,
            ]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Réconciliation du paiement effectuée.',
        ]);

        return to_route('admin.index');
    }

    public function storeCategory(Request $request): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'name_fr' => ['required', 'string', 'max:120'],
            'name_ar' => ['nullable', 'string', 'max:120'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $category = ProductCategory::query()->create([
            'name_fr' => $validated['name_fr'],
            'name_ar' => $validated['name_ar'] ?? null,
            'slug' => Str::slug((string) $validated['name_fr']).'-'.Str::lower(Str::random(3)),
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
            'is_active' => true,
        ]);

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json(['category_id' => $category->id], 201);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Catégorie créée.']);

        return to_route('admin.index');
    }

    public function storePlan(Request $request): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'price_dzd' => ['required', 'numeric', 'min:0'],
            'duration_days' => ['required', 'integer', 'min:1', 'max:3650'],
            'features' => ['nullable', 'array'],
            'features.*' => ['string', 'max:255'],
        ]);

        $plan = SubscriptionPlan::query()->create([
            'name' => $validated['name'],
            'slug' => Str::slug((string) $validated['name']).'-'.Str::lower(Str::random(3)),
            'price_dzd' => $validated['price_dzd'],
            'duration_days' => (int) $validated['duration_days'],
            'features' => $validated['features'] ?? [],
            'is_active' => true,
        ]);

        if ($request->wantsJson() && ! $request->header('X-Inertia')) {
            return response()->json(['plan_id' => $plan->id], 201);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Plan d\'abonnement créé.']);

        return to_route('admin.index');
    }
}
